package com.cloudsim.controller;

import com.cloudsim.model.VmConfig;
import com.cloudsim.repository.VmConfigRepository;
import java.util.List;
import javax.validation.Valid;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/vms")
public class VmConfigController {
  private final VmConfigRepository vmRepo;

  public VmConfigController(VmConfigRepository vmRepo) {
    this.vmRepo = vmRepo;
  }

  @GetMapping
  public List<VmConfig> listVms() {
    return vmRepo.findAll(Sort.by(Sort.Direction.DESC, "createdAt"));
  }

  @PostMapping
  public ResponseEntity<VmConfig> createVm(@Valid @RequestBody VmConfig vm) {
    return ResponseEntity.ok(vmRepo.save(vm));
  }

  @DeleteMapping("/{id}")
  public ResponseEntity<Void> deleteVm(@PathVariable Long id) {
    if (vmRepo.existsById(id)) {
      vmRepo.deleteById(id);
    }
    return ResponseEntity.noContent().build();
  }
}
