package com.cloudsim.repository;

import com.cloudsim.model.SimulationRecord;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SimulationRecordRepository extends JpaRepository<SimulationRecord, Long> {}
