package com.autoreel.repository;

import com.autoreel.entity.Reel;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface ReelRepository extends JpaRepository<Reel, Long> {
    List<Reel> findByUserId(Long userId);

    Optional<Reel> findByIdAndUserId(Long id, Long userId);
}
