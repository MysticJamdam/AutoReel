package com.autoreel.client;

import com.fasterxml.jackson.databind.JsonNode;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.reactive.function.BodyInserters;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;

@Component
public class InstagramOAuthClient {

    private static final Logger log = LoggerFactory.getLogger(InstagramOAuthClient.class);
    private static final String GRAPH_API_URL = "https://graph.facebook.com/v21.0";

    private final WebClient webClient;

    public InstagramOAuthClient(WebClient.Builder webClientBuilder) {
        this.webClient = webClientBuilder.build();
    }

    /**
     * Exchange authorization code for short-lived Facebook access token
     */
    public TokenResponse exchangeCodeForToken(String clientId, String clientSecret,
            String code, String redirectUri) {
        MultiValueMap<String, String> formData = new LinkedMultiValueMap<>();
        formData.add("client_id", clientId);
        formData.add("client_secret", clientSecret);
        formData.add("grant_type", "authorization_code");
        formData.add("redirect_uri", redirectUri);
        formData.add("code", code);

        try {
            JsonNode response = webClient.post()
                    .uri(GRAPH_API_URL + "/oauth/access_token")
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .body(BodyInserters.fromFormData(formData))
                    .retrieve()
                    .bodyToMono(JsonNode.class)
                    .block();

            if (response != null && response.has("access_token")) {
                return new TokenResponse(
                        response.get("access_token").asText(),
                        null,
                        response.has("expires_in") ? response.get("expires_in").asLong() : 3600L);
            }
            throw new RuntimeException("Failed to get access token from Facebook");
        } catch (WebClientResponseException e) {
            log.error("Facebook token exchange error: {}", e.getResponseBodyAsString());
            throw new RuntimeException("Instagram API error: " + e.getResponseBodyAsString(), e);
        }
    }

    /**
     * Exchange short-lived Facebook token for long-lived token (60 days)
     */
    public TokenResponse exchangeForLongLivedToken(String clientSecret, String shortLivedToken) {
        try {
            // For Facebook Graph API, we need the app ID as well
            // We'll pass client_secret and use fb_exchange_token grant type
            JsonNode response = webClient.get()
                    .uri(uriBuilder -> uriBuilder
                            .scheme("https")
                            .host("graph.facebook.com")
                            .path("/v21.0/oauth/access_token")
                            .queryParam("grant_type", "fb_exchange_token")
                            .queryParam("client_id", "{client_id}")  // Will be set by caller
                            .queryParam("client_secret", clientSecret)
                            .queryParam("fb_exchange_token", shortLivedToken)
                            .build())
                    .retrieve()
                    .bodyToMono(JsonNode.class)
                    .block();

            if (response != null && response.has("access_token")) {
                return new TokenResponse(
                        response.get("access_token").asText(),
                        null,
                        response.has("expires_in") ? response.get("expires_in").asLong() : 5184000);
            }
            throw new RuntimeException("Failed to exchange for long-lived token");
        } catch (WebClientResponseException e) {
            log.error("Long-lived token exchange error: {}", e.getResponseBodyAsString());
            // If long-lived exchange fails, just use the short-lived token
            log.warn("Falling back to short-lived token");
            return new TokenResponse(shortLivedToken, null, 3600L);
        }
    }

    /**
     * Overloaded version that accepts clientId for the long-lived token exchange
     */
    public TokenResponse exchangeForLongLivedToken(String clientId, String clientSecret, String shortLivedToken) {
        try {
            JsonNode response = webClient.get()
                    .uri(uriBuilder -> uriBuilder
                            .scheme("https")
                            .host("graph.facebook.com")
                            .path("/v21.0/oauth/access_token")
                            .queryParam("grant_type", "fb_exchange_token")
                            .queryParam("client_id", clientId)
                            .queryParam("client_secret", clientSecret)
                            .queryParam("fb_exchange_token", shortLivedToken)
                            .build())
                    .retrieve()
                    .bodyToMono(JsonNode.class)
                    .block();

            if (response != null && response.has("access_token")) {
                return new TokenResponse(
                        response.get("access_token").asText(),
                        null,
                        response.has("expires_in") ? response.get("expires_in").asLong() : 5184000);
            }
            throw new RuntimeException("Failed to exchange for long-lived token");
        } catch (WebClientResponseException e) {
            log.error("Long-lived token exchange error: {}", e.getResponseBodyAsString());
            log.warn("Falling back to short-lived token");
            return new TokenResponse(shortLivedToken, null, 3600L);
        }
    }

    /**
     * Get Instagram Business Account by fetching user's Facebook Pages
     * and finding the linked Instagram account
     */
    public UserProfile getUserProfile(String accessToken) {
        try {
            // Step 1: Get the user's Facebook Pages
            JsonNode pagesResponse = webClient.get()
                    .uri(uriBuilder -> uriBuilder
                            .scheme("https")
                            .host("graph.facebook.com")
                            .path("/v21.0/me/accounts")
                            .queryParam("access_token", accessToken)
                            .build())
                    .retrieve()
                    .bodyToMono(JsonNode.class)
                    .block();

            if (pagesResponse != null && pagesResponse.has("data") && pagesResponse.get("data").size() > 0) {
                // Step 2: For the first page, get the linked Instagram Business Account
                JsonNode firstPage = pagesResponse.get("data").get(0);
                String pageId = firstPage.get("id").asText();
                String pageAccessToken = firstPage.has("access_token") ? firstPage.get("access_token").asText() : accessToken;

                JsonNode igAccountResponse = webClient.get()
                        .uri(uriBuilder -> uriBuilder
                                .scheme("https")
                                .host("graph.facebook.com")
                                .path("/v21.0/" + pageId)
                                .queryParam("fields", "instagram_business_account")
                                .queryParam("access_token", pageAccessToken)
                                .build())
                        .retrieve()
                        .bodyToMono(JsonNode.class)
                        .block();

                if (igAccountResponse != null && igAccountResponse.has("instagram_business_account")) {
                    String igAccountId = igAccountResponse.get("instagram_business_account").get("id").asText();

                    // Step 3: Get the Instagram account username
                    JsonNode igProfile = webClient.get()
                            .uri(uriBuilder -> uriBuilder
                                    .scheme("https")
                                    .host("graph.facebook.com")
                                    .path("/v21.0/" + igAccountId)
                                    .queryParam("fields", "id,username")
                                    .queryParam("access_token", pageAccessToken)
                                    .build())
                            .retrieve()
                            .bodyToMono(JsonNode.class)
                            .block();

                    if (igProfile != null) {
                        return new UserProfile(
                                igProfile.has("id") ? igProfile.get("id").asText() : igAccountId,
                                igProfile.has("username") ? igProfile.get("username").asText() : "instagram_user");
                    }
                }

                // Fallback: use the Facebook page name if no IG account linked
                log.warn("No Instagram Business Account found linked to Facebook Page");
                return new UserProfile(pageId,
                        firstPage.has("name") ? firstPage.get("name").asText() : "user");
            }

            // Fallback: try getting basic user info
            JsonNode meResponse = webClient.get()
                    .uri(uriBuilder -> uriBuilder
                            .scheme("https")
                            .host("graph.facebook.com")
                            .path("/v21.0/me")
                            .queryParam("fields", "id,name")
                            .queryParam("access_token", accessToken)
                            .build())
                    .retrieve()
                    .bodyToMono(JsonNode.class)
                    .block();

            if (meResponse != null) {
                return new UserProfile(
                        meResponse.has("id") ? meResponse.get("id").asText() : null,
                        meResponse.has("name") ? meResponse.get("name").asText() : null);
            }

            throw new RuntimeException("Failed to get user profile");
        } catch (WebClientResponseException e) {
            log.error("Profile fetch error: {}", e.getResponseBodyAsString());
            throw new RuntimeException("Instagram API error: " + e.getResponseBodyAsString(), e);
        }
    }

    /**
     * Publish a video reel to Instagram via the Graph API.
     * Flow: 1) Create media container  2) Wait for processing  3) Publish
     *
     * @param igUserId     The Instagram Business Account ID
     * @param accessToken  The page/user access token
     * @param videoUrl     Public URL of the video
     * @param caption      Optional caption
     * @return The published media ID
     */
    public String publishReel(String igUserId, String accessToken, String videoUrl, String caption) {
        try {
            // Step 1: Create media container
            log.info(">>> PUBLISH: Creating media container for IG user {}", igUserId);

            var bodyBuilder = new LinkedMultiValueMap<String, String>();
            bodyBuilder.add("video_url", videoUrl);
            bodyBuilder.add("media_type", "REELS");
            bodyBuilder.add("access_token", accessToken);
            if (caption != null && !caption.isEmpty()) {
                bodyBuilder.add("caption", caption);
            }

            JsonNode containerResponse = webClient.post()
                    .uri(GRAPH_API_URL + "/" + igUserId + "/media")
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .body(BodyInserters.fromFormData(bodyBuilder))
                    .retrieve()
                    .bodyToMono(JsonNode.class)
                    .block();

            if (containerResponse == null || !containerResponse.has("id")) {
                throw new RuntimeException("Failed to create media container: " + containerResponse);
            }

            String containerId = containerResponse.get("id").asText();
            log.info(">>> PUBLISH: Media container created: {}", containerId);

            // Step 2: Poll for processing status
            String status = "IN_PROGRESS";
            int maxAttempts = 30;
            int attempt = 0;
            while ("IN_PROGRESS".equals(status) && attempt < maxAttempts) {
                Thread.sleep(2000); // Wait 2 seconds between polls
                attempt++;

                JsonNode statusResponse = webClient.get()
                        .uri(uriBuilder -> uriBuilder
                                .scheme("https")
                                .host("graph.facebook.com")
                                .path("/v21.0/" + containerId)
                                .queryParam("fields", "status_code")
                                .queryParam("access_token", accessToken)
                                .build())
                        .retrieve()
                        .bodyToMono(JsonNode.class)
                        .block();

                if (statusResponse != null && statusResponse.has("status_code")) {
                    status = statusResponse.get("status_code").asText();
                    log.info(">>> PUBLISH: Container status (attempt {}): {}", attempt, status);
                }
            }

            if (!"FINISHED".equals(status)) {
                throw new RuntimeException("Media processing failed or timed out. Status: " + status);
            }

            // Step 3: Publish the container
            log.info(">>> PUBLISH: Publishing container {}", containerId);

            var publishBody = new LinkedMultiValueMap<String, String>();
            publishBody.add("creation_id", containerId);
            publishBody.add("access_token", accessToken);

            JsonNode publishResponse = webClient.post()
                    .uri(GRAPH_API_URL + "/" + igUserId + "/media_publish")
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .body(BodyInserters.fromFormData(publishBody))
                    .retrieve()
                    .bodyToMono(JsonNode.class)
                    .block();

            if (publishResponse == null || !publishResponse.has("id")) {
                throw new RuntimeException("Failed to publish media: " + publishResponse);
            }

            String mediaId = publishResponse.get("id").asText();
            log.info(">>> PUBLISH: Successfully published! Media ID: {}", mediaId);
            return mediaId;

        } catch (WebClientResponseException e) {
            log.error("Instagram publish error: {}", e.getResponseBodyAsString());
            throw new RuntimeException("Instagram API error: " + e.getResponseBodyAsString(), e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new RuntimeException("Publishing interrupted", e);
        }
    }

    public record TokenResponse(String accessToken, String userId, Long expiresIn) {
        public TokenResponse(String accessToken, String userId) {
            this(accessToken, userId, null);
        }
    }

    public record UserProfile(String id, String username) {
    }
}
