package com.autoreel.controller;

import com.autoreel.dto.request.InstagramCredentialsRequest;
import com.autoreel.dto.response.SocialStatusResponse;
import com.autoreel.security.UserPrincipal;
import com.autoreel.service.SocialService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/social")
public class SocialController {

    private final SocialService socialService;

    public SocialController(SocialService socialService) {
        this.socialService = socialService;
    }

    @GetMapping("/instagram/status")
    public ResponseEntity<SocialStatusResponse> getInstagramStatus(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(socialService.getInstagramStatus(principal.getId()));
    }

    @PostMapping("/instagram/credentials")
    public ResponseEntity<SocialStatusResponse> saveInstagramCredentials(
            @RequestBody InstagramCredentialsRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(socialService.saveInstagramCredentials(
                request.getClientId(), request.getClientSecret(), principal.getId()));
    }

    @GetMapping("/instagram/has-credentials")
    public ResponseEntity<Map<String, Boolean>> hasCredentials(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(Map.of("hasCredentials", socialService.hasCredentials(principal.getId())));
    }

    @GetMapping("/instagram/connect")
    public ResponseEntity<Map<String, String>> getInstagramConnectUrl(
            @AuthenticationPrincipal UserPrincipal principal) {
        String url = socialService.getInstagramConnectUrl(principal.getId());
        return ResponseEntity.ok(Map.of("url", url));
    }

    @GetMapping("/instagram/callback")
    public ResponseEntity<String> handleInstagramCallback(
            @RequestParam String code,
            @RequestParam Long state) {
        try {
            socialService.handleInstagramCallback(code, state);
            // Redirect to frontend with success
            return ResponseEntity.status(302)
                    .header("Location", "http://localhost:5173/dashboard?instagram=connected")
                    .build();
        } catch (Exception e) {
            // Redirect to frontend with error
            return ResponseEntity.status(302)
                    .header("Location", "http://localhost:5173/dashboard?instagram=error&message=" + e.getMessage())
                    .build();
        }
    }

    @PostMapping("/instagram/disconnect")
    public ResponseEntity<SocialStatusResponse> disconnectInstagram(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(socialService.disconnectInstagram(principal.getId()));
    }
}
