package com.autoreel.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.http.*;
import org.springframework.web.client.RestTemplate;

import java.util.List;
import java.util.Map;
import java.util.HashMap;
import java.util.concurrent.CompletableFuture;

@Service
public class AiService {

    @Value("${app.ai-service.url}")
    private String aiServiceUrl;

    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;

    public AiService() {
        this.restTemplate = new RestTemplate();
        this.objectMapper = new ObjectMapper();
    }

    /**
     * Generate a video reel from uploaded images using the Python video service.
     *
     * @param style        The video style (cinematic, upbeat, minimal, retro,
     *                     nature, tech)
     * @param customPrompt Optional custom instructions
     * @param imagePaths   List of paths to the uploaded images
     * @return CompletableFuture with the video URL
     */
    public CompletableFuture<String> generateReel(String style, String customPrompt, List<String> imagePaths) {
        return CompletableFuture.supplyAsync(() -> {
            try {
                // Prepare request body
                Map<String, Object> requestBody = new HashMap<>();
                requestBody.put("image_paths", imagePaths);
                requestBody.put("style", style != null ? style : "cinematic");
                requestBody.put("custom_prompt", customPrompt != null ? customPrompt : "");

                // Set headers
                HttpHeaders headers = new HttpHeaders();
                headers.setContentType(MediaType.APPLICATION_JSON);

                // Create request entity
                HttpEntity<Map<String, Object>> request = new HttpEntity<>(requestBody, headers);

                // Make POST request to Python video service
                String generateUrl = aiServiceUrl.replace("/generate", "") + "/generate";
                ResponseEntity<String> response = restTemplate.postForEntity(
                        generateUrl,
                        request,
                        String.class);

                if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                    // Parse response
                    JsonNode jsonResponse = objectMapper.readTree(response.getBody());

                    if (jsonResponse.has("video_url")) {
                        String videoId = jsonResponse.get("video_id").asText();

                        // Return relative video URL (frontend will proxy to Python service)
                        return "/video/" + videoId;
                    } else if (jsonResponse.has("error")) {
                        throw new RuntimeException("Video generation failed: " + jsonResponse.get("error").asText());
                    }
                }

                throw new RuntimeException("Unexpected response from video service");

            } catch (Exception e) {
                throw new RuntimeException("Failed to generate video: " + e.getMessage(), e);
            }
        });
    }

    /**
     * Legacy method for backward compatibility
     */
    public CompletableFuture<String> generateReel(String style, String customPrompt, int imageCount) {
        // This is a fallback that returns a mock URL
        // The actual implementation should use the method with image paths
        return CompletableFuture.supplyAsync(() -> {
            try {
                Thread.sleep(3000);
                return "https://storage.example.com/reels/" + System.currentTimeMillis() + ".mp4";
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw new RuntimeException("AI generation interrupted", e);
            }
        });
    }

    /**
     * Check if the video service is available
     */
    public boolean isServiceHealthy() {
        try {
            String healthUrl = aiServiceUrl.replace("/generate", "") + "/health";
            ResponseEntity<String> response = restTemplate.getForEntity(healthUrl, String.class);
            return response.getStatusCode().is2xxSuccessful();
        } catch (Exception e) {
            return false;
        }
    }
}
