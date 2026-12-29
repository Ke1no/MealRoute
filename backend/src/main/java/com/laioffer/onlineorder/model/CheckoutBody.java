package com.laioffer.onlineorder.model;

import java.math.BigDecimal;
import java.util.Map;

/** The displayed total and quantities keyed by order line ID, used only for comparison. */
public record CheckoutBody(BigDecimal totalPrice, Map<Long, Integer> quantities) {}
