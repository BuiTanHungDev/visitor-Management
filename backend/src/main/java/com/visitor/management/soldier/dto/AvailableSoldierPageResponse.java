package com.visitor.management.soldier.dto;

import java.util.List;

public record AvailableSoldierPageResponse(
        List<AvailableSoldierResponse> content,
        long totalElements,
        int totalPages,
        int number,
        int size
) {
}