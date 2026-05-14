package com.autoreel.controller;

import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

import java.io.File;

@RestController
@RequestMapping("/api/video")
public class VideoController {

    @GetMapping("/{filename}")
    public ResponseEntity<Resource> serveVideo(@PathVariable String filename) {
        String uploadDir = System.getProperty("user.dir") + File.separator + "uploads";
        File videoFile = new File(uploadDir, filename);

        if (!videoFile.exists()) {
            return ResponseEntity.notFound().build();
        }

        Resource resource = new FileSystemResource(videoFile);

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType("video/mp4"))
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + filename + "\"")
                .body(resource);
    }
}
