
package com.visitor.management.soldier.repository;

import com.visitor.management.soldier.entity.SoldierContact;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface SoldierContactRepository
        extends JpaRepository<SoldierContact, UUID> {

    List<SoldierContact> findBySoldier_Id(UUID soldierId);

    void deleteBySoldier_Id(UUID soldierId);

    List<SoldierContact> findByPhoneNumber(String phoneNumber);
}
