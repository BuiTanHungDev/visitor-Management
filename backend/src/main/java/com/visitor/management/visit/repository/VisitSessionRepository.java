
package com.visitor.management.visit.repository;

import com.visitor.management.visit.entity.VisitSession;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface VisitSessionRepository
        extends JpaRepository<VisitSession, UUID> {
}
