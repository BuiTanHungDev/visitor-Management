package com.visitor.management.soldier.repository;

import com.visitor.management.soldier.entity.Soldier;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.UUID;

public interface SoldierRepository extends
        JpaRepository<Soldier, UUID>,
        JpaSpecificationExecutor<Soldier> {

    /**
     * Kiểm tra quân nhân trùng họ tên trong cùng đơn vị.
     * Chuẩn hóa khoảng trắng và không phân biệt chữ hoa/thường.
     */
    @Query(value = """
            SELECT EXISTS (
                SELECT 1
                FROM soldiers s
                WHERE s.unit_id = :unitId
                  AND lower(regexp_replace(trim(s.full_name), '\\s+', ' ', 'g'))
                      = lower(regexp_replace(trim(:fullName), '\\s+', ' ', 'g'))
            )
            """, nativeQuery = true)
    boolean existsDuplicateSoldier(
            @Param("fullName") String fullName,
            @Param("unitId") UUID unitId
    );

    /**
     * Kiểm tra có quân nhân nào đang tham chiếu đến đơn vị không.
     * Không phân biệt trạng thái quân nhân.
     */
    @Query(value = """
            SELECT EXISTS (
                SELECT 1
                FROM soldiers
                WHERE unit_id = :unitId
            )
            """, nativeQuery = true)
    boolean existsSoldierAssignedToUnit(
            @Param("unitId") UUID unitId
    );
}