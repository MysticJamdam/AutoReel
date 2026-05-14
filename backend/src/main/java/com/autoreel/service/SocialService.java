package com.autoreel.service;

import com.autoreel.client.InstagramOAuthClient;
import com.autoreel.dto.response.SocialStatusResponse;
import com.autoreel.entity.SocialAccount;
import com.autoreel.entity.User;
import com.autoreel.exception.ResourceNotFoundException;
import com.autoreel.repository.SocialAccountRepository;
import com.autoreel.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;

@Service
public class SocialService {

    private final SocialAccountRepository socialAccountRepository;
    private final UserRepository userRepository;
    private final InstagramOAuthClient instagramOAuthClient;

    @Value("${app.instagram.redirect-uri}")
    private String redirectUri;

    public SocialService(SocialAccountRepository socialAccountRepository,
            UserRepository userRepository,
            InstagramOAuthClient instagramOAuthClient) {
        this.socialAccountRepository = socialAccountRepository;
        this.userRepository = userRepository;
        this.instagramOAuthClient = instagramOAuthClient;
    }

    public SocialStatusResponse getInstagramStatus(Long userId) {
        SocialAccount account = socialAccountRepository.findByUserId(userId).orElse(null);
        return SocialStatusResponse.fromEntity(account);
    }

    public String getInstagramConnectUrl(Long userId) {
        SocialAccount account = socialAccountRepository.findByUserId(userId)
                .orElseThrow(() -> new IllegalStateException("Please save your Instagram credentials first"));

        if (account.getClientId() == null || account.getClientId().isEmpty()) {
            throw new IllegalStateException("Please save your Instagram credentials first");
        }

        String scope = "instagram_basic,instagram_content_publish,pages_show_list,pages_read_engagement";
        return String.format(
                "https://www.facebook.com/v21.0/dialog/oauth?client_id=%s&redirect_uri=%s&scope=%s&response_type=code&state=%d",
                account.getClientId(), redirectUri, scope, userId);
    }

    @Transactional
    public SocialStatusResponse saveInstagramCredentials(String clientId, String clientSecret, Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        SocialAccount account = socialAccountRepository.findByUserId(userId)
                .orElseGet(() -> {
                    SocialAccount newAccount = new SocialAccount();
                    newAccount.setUser(user);
                    newAccount.setPlatform(SocialAccount.Platform.INSTAGRAM);
                    return newAccount;
                });

        account.setClientId(clientId);
        account.setClientSecret(clientSecret);
        socialAccountRepository.save(account);

        return SocialStatusResponse.fromEntity(account);
    }

    @Transactional
    public SocialStatusResponse handleInstagramCallback(String code, Long userId) {
        userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        SocialAccount account = socialAccountRepository.findByUserId(userId)
                .orElseThrow(() -> new IllegalStateException("No credentials found for user"));

        if (account.getClientId() == null || account.getClientSecret() == null) {
            throw new IllegalStateException("Instagram credentials not configured");
        }

        // Exchange code for short-lived token
        InstagramOAuthClient.TokenResponse shortLivedToken = instagramOAuthClient
                .exchangeCodeForToken(account.getClientId(), account.getClientSecret(), code, redirectUri);

        // Exchange for long-lived token (60 days)
        InstagramOAuthClient.TokenResponse longLivedToken = instagramOAuthClient
                .exchangeForLongLivedToken(account.getClientId(), account.getClientSecret(), shortLivedToken.accessToken());

        // Get user profile
        InstagramOAuthClient.UserProfile profile = instagramOAuthClient
                .getUserProfile(longLivedToken.accessToken());

        // Update account
        account.setAccessToken(longLivedToken.accessToken());
        account.setUsername(profile.username());
        account.setAccountId(profile.id());
        account.setConnected(true);
        account.setConnectedAt(LocalDateTime.now());
        account.setTokenExpiresAt(LocalDateTime.now().plusSeconds(longLivedToken.expiresIn()));

        socialAccountRepository.save(account);

        return SocialStatusResponse.fromEntity(account);
    }

    @Transactional
    public SocialStatusResponse disconnectInstagram(Long userId) {
        SocialAccount account = socialAccountRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Instagram not connected"));

        account.setConnected(false);
        account.setAccessToken(null);
        socialAccountRepository.save(account);

        return SocialStatusResponse.fromEntity(account);
    }

    public boolean hasCredentials(Long userId) {
        return socialAccountRepository.findByUserId(userId)
                .map(account -> account.getClientId() != null && !account.getClientId().isEmpty())
                .orElse(false);
    }
}
