package com.neasaa.finance.provider.model;

import java.time.LocalDate;
import java.util.List;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class OptionExpirationData {

    private LocalDate expiryDate;
    private String frequency;
    private List<OptionContractData> contracts;
}
