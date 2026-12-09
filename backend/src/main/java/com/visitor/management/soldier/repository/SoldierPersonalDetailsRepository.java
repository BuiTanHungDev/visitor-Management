
package com.visitor.management.soldier.repository;

import com.visitor.management.soldier.entity.SoldierPersonalDetails;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface SoldierPersonalDetailsRepository
        extends JpaRepository<SoldierPersonalDetails, UUID> {

    Optional<SoldierPersonalDetails> findBySoldier_Id(UUID soldierId);

    boolean existsBySoldier_Id(UUID soldierId);
}
