package com.autoreel.service;

import com.autoreel.client.InstagramOAuthClient;
import com.autoreel.dto.request.GenerateReelRequest;
import com.autoreel.dto.request.PublishRequest;
import com.autoreel.dto.response.ReelResponse;
import com.autoreel.entity.Reel;
import com.autoreel.entity.SocialAccount;
import com.autoreel.entity.Upload;
import com.autoreel.entity.User;
import com.autoreel.exception.AuthException;
import com.autoreel.exception.ResourceNotFoundException;
import com.autoreel.repository.ReelRepository;
import com.autoreel.repository.SocialAccountRepository;
import com.autoreel.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class ReelService {

    private final ReelRepository reelRepository;
    private final UserRepository userRepository;
    private final SocialAccountRepository socialAccountRepository;
    private final UploadService uploadService;
    private final AiService aiService;
    private final InstagramOAuthClient instagramOAuthClient;
    private final InstagramPublishService instagramPublishService;

    public ReelService(ReelRepository reelRepository, UserRepository userRepository,
            SocialAccountRepository socialAccountRepository, UploadService uploadService,
            AiService aiService, InstagramOAuthClient instagramOAuthClient,
            InstagramPublishService instagramPublishService) {
        this.reelRepository = reelRepository;
        this.userRepository = userRepository;
        this.socialAccountRepository = socialAccountRepository;
        this.uploadService = uploadService;
        this.aiService = aiService;
        this.instagramOAuthClient = instagramOAuthClient;
        this.instagramPublishService = instagramPublishService;
    }

    @Transactional
    public ReelResponse generateReel(Long userId, GenerateReelRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        List<Upload> uploads = uploadService.getUploadsByIds(request.getUploadIds(), userId);
        if (uploads.isEmpty()) {
            throw new ResourceNotFoundException("No valid uploads found");
        }

        // Get the file paths from uploads
        List<String> imagePaths = uploads.stream()
                .map(Upload::getFilePath)
                .filter(path -> path != null && !path.isEmpty())
                .collect(Collectors.toList());

        if (imagePaths.isEmpty()) {
            throw new ResourceNotFoundException("No valid image files found");
        }

        Reel reel = new Reel();
        reel.setUser(user);
        reel.setStyle(request.getStyle());
        reel.setCustomPrompt(request.getCustomPrompt());
        reel.setStatus(Reel.ReelStatus.GENERATING);

        reel = reelRepository.save(reel);

        for (Upload upload : uploads) {
            upload.setReel(reel);
        }
        reel.setUploads(uploads);

        final Long reelId = reel.getId();

        // Call the AI service with actual image paths
        aiService.generateReel(request.getStyle(), request.getCustomPrompt(), imagePaths)
                .thenAccept(videoUrl -> {
                    reelRepository.findById(reelId).ifPresent(r -> {
                        r.setVideoUrl(videoUrl);
                        r.setStatus(Reel.ReelStatus.COMPLETED);
                        reelRepository.save(r);
                    });
                })
                .exceptionally(ex -> {
                    reelRepository.findById(reelId).ifPresent(r -> {
                        r.setStatus(Reel.ReelStatus.FAILED);
                        reelRepository.save(r);
                    });
                    ex.printStackTrace();
                    return null;
                });

        return ReelResponse.fromEntity(reel);
    }

    public ReelResponse getReelStatus(Long userId, Long reelId) {
        Reel reel = reelRepository.findByIdAndUserId(reelId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Reel not found"));
        return ReelResponse.fromEntity(reel);
    }

    public List<ReelResponse> getUserReels(Long userId) {
        return reelRepository.findByUserId(userId).stream()
                .map(ReelResponse::fromEntity)
                .collect(Collectors.toList());
    }

    @Transactional
    public ReelResponse publishReel(Long userId, PublishRequest request) {
        Reel reel = reelRepository.findByIdAndUserId(request.getReelId(), userId)
                .orElseThrow(() -> new ResourceNotFoundException("Reel not found"));

        if (reel.getStatus() != Reel.ReelStatus.COMPLETED) {
            throw new AuthException("Reel is not ready for publishing");
        }

        SocialAccount socialAccount = socialAccountRepository.findByUserId(userId)
                .orElseThrow(() -> new AuthException("Instagram not connected"));

        if (!socialAccount.getConnected()) {
            throw new AuthException("Instagram not connected");
        }

        if (request.getScheduledAt() != null) {
            reel.setScheduledAt(request.getScheduledAt());
        } else {
            // Actually publish to Instagram
            try {
                String videoUrl = reel.getVideoUrl();
                
                // Parse out the filename and construct absolute local path for resumable upload
                String filename = videoUrl.substring(videoUrl.lastIndexOf("/") + 1);
                String videoPath = System.getProperty("user.dir") + java.io.File.separator + "uploads" + java.io.File.separator + filename;

                instagramPublishService.publishReel(
                        socialAccount.getAccountId(),
                        socialAccount.getAccessToken(),
                        null, // public url (fallback)
                        request.getCaption() != null ? request.getCaption() : "Published via AutoReel",
                        videoPath
                );
                reel.setPublishedAt(LocalDateTime.now());
                reel.setStatus(Reel.ReelStatus.PUBLISHED);
            } catch (Exception e) {
                reel.setErrorMessage(e.getMessage());
                reel.setStatus(Reel.ReelStatus.FAILED);
            }
        }

        reel = reelRepository.save(reel);
        return ReelResponse.fromEntity(reel);
    }

    public User getUserById(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    @Transactional
    public Reel saveReel(Reel reel) {
        return reelRepository.save(reel);
    }
}
