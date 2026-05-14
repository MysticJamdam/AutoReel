package com.autoreel.controller;

import com.autoreel.dto.request.GenerateReelRequest;
import com.autoreel.dto.request.PublishRequest;
import com.autoreel.dto.response.ReelResponse;
import com.autoreel.security.UserPrincipal;
import com.autoreel.service.ReelService;
import com.autoreel.service.TextOverlayService;
import com.fasterxml.jackson.databind.JsonNode;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/reels")
public class ReelController {

    private final ReelService reelService;
    private final TextOverlayService textOverlayService;

    public ReelController(ReelService reelService, TextOverlayService textOverlayService) {
        this.reelService = reelService;
        this.textOverlayService = textOverlayService;
    }

    @PostMapping("/generate")
    public ResponseEntity<ReelResponse> generateReel(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody GenerateReelRequest request) {
        return ResponseEntity.ok(reelService.generateReel(principal.getId(), request));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ReelResponse> getReelStatus(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {
        return ResponseEntity.ok(reelService.getReelStatus(principal.getId(), id));
    }

    @GetMapping
    public ResponseEntity<List<ReelResponse>> getUserReels(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(reelService.getUserReels(principal.getId()));
    }

    @PostMapping("/publish")
    public ResponseEntity<ReelResponse> publishReel(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody PublishRequest request) {
        return ResponseEntity.ok(reelService.publishReel(principal.getId(), request));
    }

    @GetMapping("/ffmpeg-status")
    public ResponseEntity<Map<String, Boolean>> getFfmpegStatus() {
        boolean available = textOverlayService.isFfmpegAvailable();
        return ResponseEntity.ok(Map.of("available", available));
    }

    @PostMapping("/{id}/text-overlay")
    public ResponseEntity<Map<String, String>> applyTextOverlay(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @RequestBody JsonNode request) {
        try {
            // Get the reel to find the video file path
            var reelResponse = reelService.getReelStatus(principal.getId(), id);
            String videoUrl = reelResponse.getVideoUrl();
            
            // Resolve the actual file path from the video URL
            // videoUrl is like /api/reels/video/1234_filename.mp4
            String filename = videoUrl.substring(videoUrl.lastIndexOf("/") + 1);
            String videoPath = System.getProperty("user.dir") + java.io.File.separator + "uploads" + java.io.File.separator + filename;
            
            JsonNode overlays = request.get("overlays");
            String overlaysJson = overlays.toString();
            
            // applyTextOverlays returns CompletableFuture<String> with the output path
            String outputPath = textOverlayService.applyTextOverlays(videoPath, overlaysJson).get();
            
            // Build new video URL from output path
            String outputFilename = outputPath.substring(outputPath.lastIndexOf(java.io.File.separator) + 1);
            String newVideoUrl = "/api/reels/video/" + outputFilename;
            
            return ResponseEntity.ok(Map.of("videoUrl", newVideoUrl));
        } catch (Exception e) {
            return ResponseEntity.internalServerError()
                    .body(Map.of("error", e.getMessage() != null ? e.getMessage() : "FFmpeg processing failed"));
        }
    }

    @PostMapping("/upload-video")
    public ResponseEntity<Map<String, Object>> uploadVideo(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam("file") org.springframework.web.multipart.MultipartFile file) {
        try {
            // Save the file to absolute path
            String uploadsDir = System.getProperty("user.dir") + java.io.File.separator + "uploads";
            java.io.File dir = new java.io.File(uploadsDir);
            if (!dir.exists()) dir.mkdirs();
            
            String filename = System.currentTimeMillis() + "_" + file.getOriginalFilename();
            java.io.File dest = new java.io.File(dir, filename);
            file.transferTo(dest);
            
            // Create a reel entity
            com.autoreel.entity.User user = reelService.getUserById(principal.getId());
            com.autoreel.entity.Reel reel = new com.autoreel.entity.Reel();
            reel.setUser(user);
            reel.setStyle("uploaded");
            reel.setVideoUrl("/api/reels/video/" + filename);
            reel.setStatus(com.autoreel.entity.Reel.ReelStatus.COMPLETED);
            reel = reelService.saveReel(reel);

            Map<String, Object> response = new java.util.HashMap<>();
            response.put("id", reel.getId());
            response.put("videoUrl", reel.getVideoUrl());
            response.put("style", "uploaded");
            response.put("status", "COMPLETED");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.internalServerError()
                    .body(Map.of("error", (Object) e.getMessage()));
        }
    }

    @GetMapping("/video/{filename}")
    public ResponseEntity<org.springframework.core.io.Resource> serveVideo(@PathVariable String filename) {
        try {
            java.io.File file = new java.io.File(System.getProperty("user.dir") + java.io.File.separator + "uploads", filename);
            if (!file.exists()) {
                return ResponseEntity.notFound().build();
            }
            org.springframework.core.io.Resource resource = new org.springframework.core.io.FileSystemResource(file);
            
            // Detect content type from filename
            String contentType = org.springframework.http.MediaTypeFactory.getMediaType(filename)
                    .map(Object::toString)
                    .orElse("video/mp4");

            return ResponseEntity.ok()
                    .header("Content-Type", contentType)
                    .header("Content-Length", String.valueOf(file.length()))
                    .header("Accept-Ranges", "bytes")
                    .body(resource);
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }
}
