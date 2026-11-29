
package com.visitor.management.registration.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
public class CreateVisitRegistrationRequest {

    @NotNull(message = "Vui lòng chọn quân nhân cần thăm.")
    private UUID soldierId;

    @NotNull(message = "Ngày thăm không được để trống.")
    private LocalDate visitDate;

    @NotNull(message = "Giờ dự kiến đến không được để trống.")
    private LocalTime expectedArrivalTime;

    @NotNull(message = "Giờ dự kiến rời đi không được để trống.")
    private LocalTime expectedDepartureTime;

    @Size(max = 500, message = "Mục đích thăm không được vượt quá 500 ký tự.")
    private String purpose;

    private String notes;

    /**
     * Danh sách người đi cùng.
     * Người đại diện được Backend tự động lấy từ tài khoản đăng nhập.
     */
    @Valid
    private List<RegistrationParticipantRequest> participants =
            new ArrayList<>();
}
