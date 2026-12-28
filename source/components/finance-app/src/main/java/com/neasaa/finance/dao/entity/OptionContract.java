package com.neasaa.finance.dao.entity;

import com.neasaa.base.app.entity.BaseEntity;
import java.io.Serial;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Date;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OptionContract extends BaseEntity {

    @Serial private static final long serialVersionUID = 1735330000000L;

    private long contractId;
    private int underlyingAssetId;
    private String optionType;
    private BigDecimal strikePrice;
    private LocalDate expiryDate;
    private String frequency;
    private int lotSize;
    private String optionSymbol;

    // price and Greeks (nullable — null until first price refresh)
    private BigDecimal optionPrice;
    private BigDecimal bid;
    private BigDecimal ask;
    private BigDecimal change;
    private BigDecimal changePercent;
    private Integer openInterest;
    private Integer volume;
    private BigDecimal delta;
    private BigDecimal gamma;
    private BigDecimal theta;
    private BigDecimal vega;
    private BigDecimal rho;
    private BigDecimal iv;
    private Date priceUpdatedDate;
}
