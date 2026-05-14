package com.autoreel.repository;

import com.autoreel.entity.SocialAccount;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface SocialAccountRepository extends JpaRepository<SocialAccount, Long> {
    Optional<SocialAccount> findByUserId(Long userId);
}
