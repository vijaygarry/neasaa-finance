package com.neasaa.finance.controller;

import com.neasaa.finance.operation.stock.GetStockDetailsOperation;
import com.neasaa.finance.operation.stock.GetStockOptionsOperation;
import com.neasaa.finance.operation.stock.RefreshStockDataOperation;
import com.neasaa.finance.operation.stock.RefreshStockOptionsOperation;
import com.neasaa.finance.operation.stock.SearchStockNameOperation;
import com.neasaa.finance.operation.stock.model.GetStockDetailsRequest;
import com.neasaa.finance.operation.stock.model.GetStockDetailsResponse;
import com.neasaa.finance.operation.stock.model.GetStockOptionsRequest;
import com.neasaa.finance.operation.stock.model.GetStockOptionsResponse;
import com.neasaa.finance.operation.stock.model.RefreshStockDataRequest;
import com.neasaa.finance.operation.stock.model.RefreshStockDataResponse;
import com.neasaa.finance.operation.stock.model.RefreshStockOptionsRequest;
import com.neasaa.finance.operation.stock.model.RefreshStockOptionsResponse;
import com.neasaa.finance.operation.stock.model.SearchStockNameRequest;
import com.neasaa.finance.operation.stock.model.SearchStockNameResponse;
import com.neasaa.finance.webutils.WebRequestHandler;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/stocks")
public class StockController {

    @PostMapping(value = "/search")
    @ResponseBody
    public ResponseEntity<SearchStockNameResponse> searchStockName(@RequestBody SearchStockNameRequest request)
            throws Exception {
        return WebRequestHandler.processRequest(SearchStockNameOperation.class, request);
    }

    @PostMapping("/details")
    @ResponseBody
    public ResponseEntity<GetStockDetailsResponse> getStockDetails(@RequestBody GetStockDetailsRequest request)
            throws Exception {
        return WebRequestHandler.processRequest(GetStockDetailsOperation.class, request);
    }

    @PostMapping("/refreshstockprice")
    @ResponseBody
    public ResponseEntity<RefreshStockDataResponse> refreshStockData(@RequestBody RefreshStockDataRequest request)
            throws Exception {
        return WebRequestHandler.processRequest(RefreshStockDataOperation.class, request);
    }

    @PostMapping("/options")
    @ResponseBody
    public ResponseEntity<GetStockOptionsResponse> getStockOptions(@RequestBody GetStockOptionsRequest request)
            throws Exception {
        return WebRequestHandler.processRequest(GetStockOptionsOperation.class, request);
    }

    @PostMapping("/options/refresh")
    @ResponseBody
    public ResponseEntity<RefreshStockOptionsResponse> refreshStockOptions(@RequestBody RefreshStockOptionsRequest request)
            throws Exception {
        return WebRequestHandler.processRequest(RefreshStockOptionsOperation.class, request);
    }
}
