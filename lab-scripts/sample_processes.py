#!/usr/bin/env python3
"""
Sample CPU-bound and Memory-bound Processes for VirtualBox (Ubuntu) & Amazon EC2 Lab.
Demonstrates multi-process CPU scheduling (with nice priority) and memory allocation.
"""

import multiprocessing
import os
import time


def cpu_worker(worker_id: int, nice_val: int, duration_sec: int) -> None:
    os.nice(nice_val)
    pid = os.getpid()
    print(f"[CPU Worker {worker_id}] PID={pid}, nice={nice_val} started for {duration_sec}s")
    end_time = time.time() + duration_sec
    iterations = 0
    while time.time() < end_time:
        _ = 1234567 * 7654321
        iterations += 1
    print(f"[CPU Worker {worker_id}] PID={pid} finished ({iterations:,} iterations)")


def memory_worker(mb_to_allocate: int, hold_sec: int) -> None:
    pid = os.getpid()
    print(f"[Memory Worker] PID={pid} allocating ~{mb_to_allocate} MB for {hold_sec}s...")
    # Allocate bytearray in 1 MB chunks to observe RSS growth in htop/free
    blocks = [bytearray(1024 * 1024) for _ in range(mb_to_allocate)]
    for b in blocks:
        b[0] = 1
    time.sleep(hold_sec)
    print(f"[Memory Worker] PID={pid} releasing memory.")


def main() -> None:
    print("=== Phase 2/3 Sample Process Workload ===")
    print(f"Host CPUs detected: {os.cpu_count()}")

    # Spawn 2 CPU-bound processes with different nice priorities (0 vs 10)
    p1 = multiprocessing.Process(target=cpu_worker, args=(1, 0, 15))
    p2 = multiprocessing.Process(target=cpu_worker, args=(2, 10, 15))
    p_mem = multiprocessing.Process(target=memory_worker, args=(256, 15))

    p1.start()
    p2.start()
    p_mem.start()

    p1.join()
    p2.join()
    p_mem.join()
    print("=== Sample Workload Complete ===")


if __name__ == "__main__":
    main()
