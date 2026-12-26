package com.neasaa.finance.controller;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.RequestMapping;

@Controller
public class FrontendController {

  // Catch-all for SPA routes: forwards any path that isn't an API call, static asset,
  // or file (has a dot extension) to index.html so React Router handles navigation.
  // Spring resolves /api/**, static resources, and files before this mapping is reached.
  @RequestMapping(value = {"/", "/{path:^(?!api|static|.*\\..*$).*$}/**"})
  public String forward(HttpServletRequest request) {
    return "forward:/index.html";
  }
}
