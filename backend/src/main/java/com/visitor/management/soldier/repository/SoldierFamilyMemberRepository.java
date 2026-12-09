
package com.visitor.management.soldier.repository;

import com.visitor.management.soldier.entity.SoldierFamilyMember;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface SoldierFamilyMemberRepository
        extends JpaRepository<SoldierFamilyMember, UUID> {

    List<SoldierFamilyMember> findBySoldier_Id(UUID soldierId);

    void deleteBySoldier_Id(UUID soldierId);

    long countBySoldier_Id(UUID soldierId);
}
