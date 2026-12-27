package com.laioffer.onlineorder.model;

import java.math.BigDecimal;
import java.util.List;

public record CartDto(Long id, BigDecimal totalPrice, List<OrderItemDto> orderItems) {}
