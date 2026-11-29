package com.cloudsim.controller;

import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class HealthController {
  @GetMapping("/health")
  public Map<String, Object> health() {
    Map<String, Object> res = new LinkedHashMap<>();
    res.put("status", "UP");
    res.put("service", "Cloud CPU Scheduling & VM Resource Simulator API");
    res.put("database", "MySQL");
    return res;
  }
}
