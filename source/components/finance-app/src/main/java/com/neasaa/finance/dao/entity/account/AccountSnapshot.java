package com.neasaa.finance.dao.entity.account;

import com.neasaa.base.app.entity.BaseEntity;
import com.neasaa.finance.util.OptionSymbol;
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
public class AccountSnapshot extends BaseEntity {

  @Serial private static final long serialVersionUID = 1745893230092L;

  private long accountId;
  private String accountNumber; // bank account number, populated from CSV, not persisted
  private LocalDate snapshotDate;
  private String symbol;
  private OptionSymbol optionSymbol; // option contract symbol for options; null for non-option position
  private String description;
  private BigDecimal quantity;
  private BigDecimal lastPrice;
  private BigDecimal priceChange;
  private BigDecimal currentValue;
  private BigDecimal avgCostBasis;
  private BigDecimal totalCostBasis;
  private BigDecimal dailyGainLoss;
  private BigDecimal dailyGainLossPercent;
  private BigDecimal totalGainLoss;
  private BigDecimal totalGainLossPercent;
  private BigDecimal percentOfAccount;
  private String positionType;
  private int createdBy;
  private Date createdDate;
  private int lastUpdatedBy;
  private Date lastUpdatedDate;
}
