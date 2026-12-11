
package com.visitor.management.gate.dto;

public record GateTrackingSummaryResponse(
        long totalRegistrations,
        long totalVisitors,
        long checkedInCount,
        long checkedOutCount,
        long currentlyInsideCount
) {
}
