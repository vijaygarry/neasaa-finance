package com.neasaa.finance.controller;

import com.neasaa.base.app.operation.model.EmptyOperationRequest;
import com.neasaa.finance.operation.account.GetAccountListOperation;
import com.neasaa.finance.operation.account.GetAccountSnapshotOperation;
import com.neasaa.finance.operation.account.GetSnapshotDatesOperation;
import com.neasaa.finance.operation.account.UploadAccountSnapshotOperation;
import com.neasaa.finance.operation.account.UploadAccountTransactionsOperation;
import com.neasaa.finance.operation.account.model.GetAccountListResponse;
import com.neasaa.finance.operation.account.model.GetAccountSnapshotRequest;
import com.neasaa.finance.operation.account.model.GetAccountSnapshotResponse;
import com.neasaa.finance.operation.account.model.GetSnapshotDatesRequest;
import com.neasaa.finance.operation.account.model.GetSnapshotDatesResponse;
import com.neasaa.finance.operation.account.model.UploadAccountSnapshotRequest;
import com.neasaa.finance.operation.account.model.UploadAccountSnapshotResponse;
import com.neasaa.finance.operation.account.model.UploadAccountTransactionsRequest;
import com.neasaa.finance.operation.account.model.UploadAccountTransactionsResponse;
import com.neasaa.finance.webutils.WebRequestHandler;
import java.io.File;
import java.nio.file.Files;
import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/account")
public class AccountController {

    @GetMapping("/list")
    public ResponseEntity<GetAccountListResponse> getAccountList() {
        return WebRequestHandler.processRequest(GetAccountListOperation.class, new EmptyOperationRequest());
    }

    @GetMapping("/snapshot")
    public ResponseEntity<GetAccountSnapshotResponse> getAccountSnapshot(
            @RequestParam("accountId") long accountId,
            @RequestParam(value = "selectedDate", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate selectedDate) {

        GetAccountSnapshotRequest request = new GetAccountSnapshotRequest();
        request.setAccountId(accountId);
        request.setSelectedDate(selectedDate);
        return WebRequestHandler.processRequest(GetAccountSnapshotOperation.class, request);
    }

    @GetMapping("/snapshot-dates")
    public ResponseEntity<GetSnapshotDatesResponse> getSnapshotDates(
            @RequestParam("accountId") long accountId) {
        GetSnapshotDatesRequest request = new GetSnapshotDatesRequest();
        request.setAccountId(accountId);
        return WebRequestHandler.processRequest(GetSnapshotDatesOperation.class, request);
    }

    @PostMapping(value = "/uploadsnapshot", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<UploadAccountSnapshotResponse> uploadSnapshot(
            @RequestParam("accountId") long accountId,
            @RequestParam("accountCsvFile") MultipartFile accountCsvFile) throws Exception {

        File tempFile = File.createTempFile("snapshot-", ".csv");
        try {
            accountCsvFile.transferTo(tempFile);

            UploadAccountSnapshotRequest request = new UploadAccountSnapshotRequest();
            request.setAccountId(accountId);
            request.setSnapshotCSVFilePath(tempFile.getAbsolutePath());

            return WebRequestHandler.processRequest(UploadAccountSnapshotOperation.class, request);
        } finally {
            Files.deleteIfExists(tempFile.toPath());
        }
    }

    @PostMapping(value = "/uploadtransactions", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<UploadAccountTransactionsResponse> uploadTransactions(
            @RequestParam("accountId") long accountId,
            @RequestParam("accountCsvFile") MultipartFile accountCsvFile) throws Exception {

        File tempFile = File.createTempFile("transactions-", ".csv");
        try {
            accountCsvFile.transferTo(tempFile);

            UploadAccountTransactionsRequest request = new UploadAccountTransactionsRequest();
            request.setAccountId(accountId);
            request.setTransactionsCSVFilePath(tempFile.getAbsolutePath());

            return WebRequestHandler.processRequest(UploadAccountTransactionsOperation.class, request);
        } finally {
            Files.deleteIfExists(tempFile.toPath());
        }
    }
}
