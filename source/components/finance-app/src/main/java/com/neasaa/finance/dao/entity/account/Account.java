package com.neasaa.finance.dao.entity.account;

import com.neasaa.base.app.entity.BaseEntity;
import java.io.Serial;
import java.math.BigDecimal;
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
public class Account extends BaseEntity {

  @Serial private static final long serialVersionUID = 1745893230090L;
  private long accountId;
  private int userId;
  private String accountName;
  private String platformName;
  private String platformAccountId;
  private String accountType;
  private BigDecimal currentBalance;
  private String status;
  private int createdBy;
  private Date createdDate;
  private int lastUpdatedBy;
  private Date lastUpdatedDate;
}
