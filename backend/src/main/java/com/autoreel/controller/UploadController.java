package com.autoreel.controller;

import com.autoreel.dto.response.UploadResponse;
import com.autoreel.security.UserPrincipal;
import com.autoreel.service.UploadService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.util.List;

@RestController
@RequestMapping("/api/upload")
public class UploadController {

    private final UploadService uploadService;

    public UploadController(UploadService uploadService) {
        this.uploadService = uploadService;
    }

    @PostMapping
    public ResponseEntity<UploadResponse> uploadFiles(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam("files") List<MultipartFile> files) {
        return ResponseEntity.ok(uploadService.uploadFiles(principal.getId(), files));
    }
}
