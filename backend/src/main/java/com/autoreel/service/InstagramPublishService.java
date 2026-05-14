package com.autoreel.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;

/**
 * Handles the actual publishing of video reels to Instagram
 * via the Instagram Graph API (Content Publishing API).
 *
 * Supports two flows:
 *   A) Resumable upload (preferred — uploads video bytes directly, no public URL needed)
 *      1. Create a media container (POST /{ig-user-id}/media) with media_type=REELS
 *      2. Upload binary data via POST to rupload.facebook.com
 *      3. Poll the container status until FINISHED
 *      4. Publish the container (POST /{ig-user-id}/media_publish)
 *
 *   B) URL-based upload (fallback — requires video to be hosted at a public URL)
 *      1. Create a media container with video_url
 *      2. Poll the container status until FINISHED
 *      3. Publish the container
 */
@Service
public class InstagramPublishService {

    private static final Logger log = LoggerFactory.getLogger(InstagramPublishService.class);

    private final WebClient graphClient;
    private final WebClient uploadClient;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public InstagramPublishService(WebClient.Builder webClientBuilder) {
        this.graphClient = webClientBuilder
                .baseUrl("https://graph.facebook.com")
                .codecs(configurer -> configurer.defaultCodecs().maxInMemorySize(256 * 1024 * 1024))
                .build();

        this.uploadClient = webClientBuilder
                .baseUrl("https://rupload.facebook.com")
                .codecs(configurer -> configurer.defaultCodecs().maxInMemorySize(256 * 1024 * 1024))
                .build();
    }

    /**
     * Publish a video reel to Instagram.
     *
     * @param igAccountId   The Instagram Business Account ID
     * @param accessToken   Long-lived access token
     * @param videoUrl      URL or local path of the video file (used as fallback)
     * @param caption       Caption text for the reel
     * @param localVideoPath Absolute path to the video file on disk (for resumable upload)
     * @return The published media ID
     */
    public String publishReel(String igAccountId, String accessToken,
                               String videoUrl, String caption, String localVideoPath) {
        log.info(">>> INSTAGRAM PUBLISH: Starting for account {}", igAccountId);

        // Try resumable upload first (doesn't need a public URL)
        if (localVideoPath != null) {
            File videoFile = new File(localVideoPath);
            if (videoFile.exists() && videoFile.length() > 0) {
                try {
                    return publishViaResumableUpload(igAccountId, accessToken, videoFile, caption);
                } catch (Exception e) {
                    log.warn(">>> INSTAGRAM PUBLISH: Resumable upload failed, trying URL-based: {}", e.getMessage());
                }
            } else {
                log.warn(">>> INSTAGRAM PUBLISH: Local video file not found or empty: {}", localVideoPath);
            }
        }

        // Fallback: URL-based upload (requires publicly accessible video URL)
        if (videoUrl != null && !videoUrl.isBlank() && videoUrl.startsWith("http")) {
            return publishViaUrl(igAccountId, accessToken, videoUrl, caption);
        }

        throw new RuntimeException(
                "Cannot publish to Instagram: no local video file found and no valid public video URL. " +
                "Local path: " + localVideoPath + ", URL: " + videoUrl);
    }

    /**
     * Legacy method for backward compatibility (URL-based only).
     */
    public String publishReel(String igAccountId, String accessToken,
                               String videoUrl, String caption) {
        return publishReel(igAccountId, accessToken, videoUrl, caption, null);
    }

    // ─── Resumable Upload Flow ────────────────────────────────────────────

    private String publishViaResumableUpload(String igAccountId, String accessToken,
                                              File videoFile, String caption) throws IOException {
        log.info(">>> INSTAGRAM PUBLISH [RESUMABLE]: Starting upload of {} ({} bytes)",
                videoFile.getName(), videoFile.length());

        // Step 1: Create media container (gets the upload URI)
        String[] containerResult = createMediaContainerForUpload(igAccountId, accessToken, caption);
        String containerId = containerResult[0];
        String uploadUri = containerResult[1]; // may be null
        log.info(">>> INSTAGRAM PUBLISH [RESUMABLE]: Container created: {}, uploadUri: {}", containerId, uploadUri);

        // Step 2: Upload the video binary to rupload.facebook.com
        uploadVideoBytes(containerId, uploadUri, accessToken, videoFile);
        log.info(">>> INSTAGRAM PUBLISH [RESUMABLE]: Binary upload complete");

        // Step 3: Wait for the container to finish processing
        waitForContainerReady(containerId, accessToken);
        log.info(">>> INSTAGRAM PUBLISH [RESUMABLE]: Container ready, publishing...");

        // Step 4: Publish the container
        String mediaId = publishContainer(igAccountId, accessToken, containerId);
        log.info(">>> INSTAGRAM PUBLISH [RESUMABLE]: Published! Media ID: {}", mediaId);

        return mediaId;
    }

    /**
     * Create a media container for resumable upload (no video_url needed).
     * Returns String[2]: [0] = container ID, [1] = upload URI (may be null).
     * The API response includes a 'uri' field pointing to rupload.facebook.com
     * which should be used for the actual binary upload.
     */
    private String[] createMediaContainerForUpload(String igAccountId, String accessToken,
                                                  String caption) {
        try {
            JsonNode response = graphClient.post()
                    .uri(uriBuilder -> uriBuilder
                            .path("/v21.0/" + igAccountId + "/media")
                            .queryParam("media_type", "REELS")
                            .queryParam("upload_type", "resumable")
                            .queryParam("caption", caption != null ? caption : "")
                            .queryParam("access_token", accessToken)
                            .build())
                    .retrieve()
                    .bodyToMono(JsonNode.class)
                    .block();

            log.info(">>> INSTAGRAM PUBLISH [RESUMABLE]: Container creation response: {}", response);

            if (response != null && response.has("id")) {
                String containerId = response.get("id").asText();
                // Meta's API returns a 'uri' field with the exact upload endpoint
                String uploadUri = response.has("uri") ? response.get("uri").asText() : null;
                return new String[] { containerId, uploadUri };
            }
            // Check for a more descriptive error from the API
            String errorMsg = response != null ? response.toString() : "null response";
            throw new RuntimeException("Failed to create Instagram media container: " + errorMsg);
        } catch (WebClientResponseException e) {
            log.error("Instagram API error creating container: {}", e.getResponseBodyAsString());
            throw new RuntimeException("Instagram API error: " + e.getResponseBodyAsString(), e);
        }
    }

    /**
     * Upload video bytes to rupload.facebook.com.
     * Uses the upload URI returned by the container creation API, or falls back
     * to the standard path: /ig-api-upload/{containerId}
     */
    private void uploadVideoBytes(String containerId, String uploadUri,
                                   String accessToken, File videoFile) throws IOException {
        byte[] videoBytes = Files.readAllBytes(videoFile.toPath());

        log.info(">>> INSTAGRAM PUBLISH [RESUMABLE]: Uploading {} bytes to rupload.facebook.com",
                videoBytes.length);

        // Use the URI from the container creation response if available,
        // otherwise construct the standard path.
        String uploadPath;
        if (uploadUri != null && !uploadUri.isBlank()) {
            // The URI from Meta is a full URL like https://rupload.facebook.com/ig-api-upload/...
            // Extract just the path portion since we already have a WebClient with the base URL set.
            if (uploadUri.contains("rupload.facebook.com")) {
                uploadPath = uploadUri.substring(uploadUri.indexOf("rupload.facebook.com") + "rupload.facebook.com".length());
            } else {
                uploadPath = uploadUri;
            }
        } else {
            uploadPath = "/ig-api-upload/" + containerId;
        }
        log.info(">>> INSTAGRAM PUBLISH [RESUMABLE]: Upload path: {}", uploadPath);

        try {
            JsonNode response = uploadClient.post()
                    .uri(uploadPath)
                    .header("Authorization", "OAuth " + accessToken)
                    .header("offset", "0")
                    .header("file_size", String.valueOf(videoBytes.length))
                    .header("Content-Type", "application/octet-stream")
                    .bodyValue(videoBytes)
                    .retrieve()
                    .bodyToMono(JsonNode.class)
                    .block();

            log.info(">>> INSTAGRAM PUBLISH [RESUMABLE]: Upload response: {}", response);

            // Check if upload was accepted (response typically has h264_s3_key or similar)
            if (response == null) {
                throw new RuntimeException("Empty response from rupload.facebook.com");
            }
        } catch (WebClientResponseException e) {
            log.error("Instagram rupload error: {} - {}", e.getStatusCode(), e.getResponseBodyAsString());
            throw new RuntimeException("Instagram video upload failed: " + e.getResponseBodyAsString(), e);
        }
    }

    // ─── URL-based Upload Flow ────────────────────────────────────────────

    private String publishViaUrl(String igAccountId, String accessToken,
                                  String videoUrl, String caption) {
        log.info(">>> INSTAGRAM PUBLISH [URL]: Using video URL: {}", videoUrl);

        // Step 1: Create media container for a REELS type
        String containerId = createMediaContainerWithUrl(igAccountId, accessToken, videoUrl, caption);
        log.info(">>> INSTAGRAM PUBLISH [URL]: Container created: {}", containerId);

        // Step 2: Wait for the container to finish processing
        waitForContainerReady(containerId, accessToken);
        log.info(">>> INSTAGRAM PUBLISH [URL]: Container ready, publishing...");

        // Step 3: Publish the container
        String mediaId = publishContainer(igAccountId, accessToken, containerId);
        log.info(">>> INSTAGRAM PUBLISH [URL]: Published! Media ID: {}", mediaId);

        return mediaId;
    }

    private String createMediaContainerWithUrl(String igAccountId, String accessToken,
                                                String videoUrl, String caption) {
        try {
            JsonNode response = graphClient.post()
                    .uri(uriBuilder -> uriBuilder
                            .path("/v21.0/" + igAccountId + "/media")
                            .queryParam("media_type", "REELS")
                            .queryParam("video_url", videoUrl)
                            .queryParam("caption", caption != null ? caption : "")
                            .queryParam("access_token", accessToken)
                            .build())
                    .retrieve()
                    .bodyToMono(JsonNode.class)
                    .block();

            if (response != null && response.has("id")) {
                return response.get("id").asText();
            }
            throw new RuntimeException("Failed to create Instagram media container: " + response);
        } catch (WebClientResponseException e) {
            log.error("Instagram API error creating container: {}", e.getResponseBodyAsString());
            throw new RuntimeException("Instagram API error: " + e.getResponseBodyAsString(), e);
        }
    }

    // ─── Shared Steps ─────────────────────────────────────────────────────

    private void waitForContainerReady(String containerId, String accessToken) {
        int maxAttempts = 60; // 60 * 5s = 5 minutes max wait
        for (int i = 0; i < maxAttempts; i++) {
            try {
                JsonNode response = graphClient.get()
                        .uri(uriBuilder -> uriBuilder
                                .path("/v21.0/" + containerId)
                                .queryParam("fields", "status_code,status")
                                .queryParam("access_token", accessToken)
                                .build())
                        .retrieve()
                        .bodyToMono(JsonNode.class)
                        .block();

                if (response != null && response.has("status_code")) {
                    String statusCode = response.get("status_code").asText();
                    String statusDetail = response.has("status") ? response.get("status").asText() : "";
                    log.info(">>> INSTAGRAM PUBLISH: Container status: {} - {}", statusCode, statusDetail);

                    if ("FINISHED".equals(statusCode)) {
                        return;
                    } else if ("ERROR".equals(statusCode)) {
                        throw new RuntimeException("Instagram media container processing failed: " + statusDetail);
                    }
                }

                Thread.sleep(5000); // Wait 5 seconds before polling again
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw new RuntimeException("Interrupted while waiting for Instagram container", e);
            } catch (WebClientResponseException e) {
                log.warn("Instagram API poll error: {}", e.getResponseBodyAsString());
            }
        }
        throw new RuntimeException("Instagram media container processing timed out");
    }

    private String publishContainer(String igAccountId, String accessToken, String containerId) {
        try {
            JsonNode response = graphClient.post()
                    .uri(uriBuilder -> uriBuilder
                            .path("/v21.0/" + igAccountId + "/media_publish")
                            .queryParam("creation_id", containerId)
                            .queryParam("access_token", accessToken)
                            .build())
                    .retrieve()
                    .bodyToMono(JsonNode.class)
                    .block();

            if (response != null && response.has("id")) {
                return response.get("id").asText();
            }
            throw new RuntimeException("Failed to publish Instagram media: " + response);
        } catch (WebClientResponseException e) {
            log.error("Instagram API error publishing: {}", e.getResponseBodyAsString());
            throw new RuntimeException("Instagram API error: " + e.getResponseBodyAsString(), e);
        }
    }
}
