package com.autoreel.service;

import com.autoreel.dto.response.UploadResponse;
import com.autoreel.entity.Upload;
import com.autoreel.entity.User;
import com.autoreel.exception.ResourceNotFoundException;
import com.autoreel.repository.UploadRepository;
import com.autoreel.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class UploadService {

    private final UploadRepository uploadRepository;
    private final UserRepository userRepository;

    @Value("${app.upload.path:uploads}")
    private String uploadPath;

    public UploadService(UploadRepository uploadRepository, UserRepository userRepository) {
        this.uploadRepository = uploadRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public UploadResponse uploadFiles(Long userId, List<MultipartFile> files) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        List<UploadResponse.UploadItem> uploadedItems = new ArrayList<>();

        // Ensure upload directory exists
        Path uploadDir = Paths.get(uploadPath);
        try {
            Files.createDirectories(uploadDir);
        } catch (IOException e) {
            throw new RuntimeException("Could not create upload directory", e);
        }

        for (MultipartFile file : files) {
            String storageKey = generateStorageKey(file.getOriginalFilename());
            Path filePath = uploadDir.resolve(storageKey.replace("uploads/", ""));

            // Save file to disk
            try {
                Files.write(filePath, file.getBytes());
            } catch (IOException e) {
                throw new RuntimeException("Failed to save file: " + file.getOriginalFilename(), e);
            }

            Upload upload = new Upload();
            upload.setUser(user);
            upload.setFilename(file.getOriginalFilename());
            upload.setStorageKey(storageKey);
            upload.setFilePath(filePath.toAbsolutePath().toString());
            upload.setContentType(file.getContentType());
            upload.setSize(file.getSize());

            upload = uploadRepository.save(upload);
            uploadedItems.add(UploadResponse.UploadItem.fromEntity(upload));
        }

        return new UploadResponse(uploadedItems);
    }

    public List<Upload> getUploadsByIds(List<Long> ids, Long userId) {
        return uploadRepository.findByIdInAndUserId(ids, userId);
    }

    /**
     * Get the file paths for a list of uploads
     */
    public List<String> getFilePaths(List<Upload> uploads) {
        return uploads.stream()
                .map(Upload::getFilePath)
                .filter(path -> path != null && !path.isEmpty())
                .collect(Collectors.toList());
    }

    private String generateStorageKey(String filename) {
        String extension = "";
        if (filename != null && filename.contains(".")) {
            extension = filename.substring(filename.lastIndexOf("."));
        }
        return "uploads/" + UUID.randomUUID() + extension;
    }
}
