
package com.visitor.management.gate.dto;

import java.util.List;

public record GateTrackingResponse(
        List<GateVisitorDetailResponse> items,
        long totalItems,
        int totalPages,
        int page,
        int size,
        GateTrackingSummaryResponse summary,
        List<UnitReportItemResponse> unitSummaries
) {
}
