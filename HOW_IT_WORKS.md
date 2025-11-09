# How It Works: RISC Pipeline Simulator

## Table of Contents
1. [Theory Overview](#theory-overview)
2. [Pipeline Architecture](#pipeline-architecture)
3. [Hazards and Solutions](#hazards-and-solutions)
4. [Code Implementation](#code-implementation)
5. [Simulation Flow](#simulation-flow)
6. [Visual Components](#visual-components)

---

## Theory Overview

### What is Pipelining?

**Pipelining** is a technique used in computer architecture to improve instruction throughput by overlapping the execution of multiple instructions. Instead of completing one instruction before starting the next, pipelining allows different stages of different instructions to execute simultaneously.

### Benefits of Pipelining

1. **Increased Throughput**: Multiple instructions progress through different stages simultaneously
2. **Better Resource Utilization**: Hardware components are used more efficiently
3. **Reduced Latency**: Instructions complete faster on average
4. **Improved Performance**: Ideal CPI (Cycles Per Instruction) approaches 1.0

### The RISC Philosophy

RISC (Reduced Instruction Set Computer) architecture emphasizes:
- **Simple instructions** that execute in one clock cycle per stage
- **Load/Store architecture** - only load/store access memory
- **Fixed instruction format** for easier decoding
- **Large register file** to reduce memory access
- **Hardwired control** for faster execution

---

## Pipeline Architecture

### The 5-Stage Pipeline

Our simulator implements a classic 5-stage RISC pipeline:

```
┌────┐    ┌────┐    ┌────┐    ┌────┐    ┌────┐
│ IF │ → │ ID │ → │ EX │ → │ MEM│ → │ WB │
└────┘    └────┘    └────┘    └────┘    └────┘
```

#### 1. IF - Instruction Fetch
**Purpose**: Retrieve the next instruction from memory

**Operations**:
- Read instruction from program counter (PC) address
- Update PC to point to next instruction
- Pass instruction to next stage

**Hardware Components**:
- Instruction Memory
- Program Counter (PC)
- Adder (PC + 4)

**Code Implementation**:
```javascript
// Instruction Fetch (IF)
if (!hazard && this.pc < this.instructions.length) {
    const instr = this.instructions[this.pc];
    instr.cycleEntered.IF = this.cycle;
    this.pipeline.IF = instr;
    cycleState.stages.IF = instr.id;
    this.pc++;
}
```

#### 2. ID - Instruction Decode
**Purpose**: Decode instruction and read operands from register file

**Operations**:
- Decode opcode and operands
- Read source registers (Rs1, Rs2)
- Generate control signals
- Check for hazards

**Hardware Components**:
- Instruction Decoder
- Register File (Read Ports)
- Control Unit
- Sign Extension Unit

**Code Implementation**:
```javascript
parseInstruction(line, index) {
    const parts = line.trim().toUpperCase().replace(/,/g, '').split(/\s+/);
    const opcode = parts[0];
    
    return {
        id: index,
        original: line.trim(),
        opcode: opcode,
        operands: parts.slice(1),
        stage: null,
        cycleEntered: {},
        stalls: 0
    };
}
```

#### 3. EX - Execute
**Purpose**: Perform arithmetic/logical operations or calculate memory address

**Operations**:
- ALU performs computation (ADD, SUB, AND, OR, etc.)
- Calculate branch target address
- Evaluate branch condition
- For load/store: calculate memory address

**Hardware Components**:
- Arithmetic Logic Unit (ALU)
- Multiplexers for operand selection
- Branch comparison unit

**Code Implementation**:
```javascript
// Execute (EX)
if (this.pipeline.EX) {
    const instr = this.pipeline.EX;
    cycleState.stages.EX = instr.id;
    this.pipeline.MEM = instr;
    this.pipeline.EX = null;
}
```

#### 4. MEM - Memory Access
**Purpose**: Access data memory for load/store instructions

**Operations**:
- Read data from memory (LOAD)
- Write data to memory (STORE)
- Pass through ALU result for other instructions

**Hardware Components**:
- Data Memory
- Memory Address Register (MAR)
- Memory Data Register (MDR)

**Code Implementation**:
```javascript
// Memory Access (MEM)
if (this.pipeline.MEM) {
    const instr = this.pipeline.MEM;
    cycleState.stages.MEM = instr.id;
    this.pipeline.WB = instr;
    this.pipeline.MEM = null;
}
```

#### 5. WB - Write Back
**Purpose**: Write results back to register file

**Operations**:
- Write ALU result to destination register
- Write loaded data to destination register
- Complete instruction execution

**Hardware Components**:
- Register File (Write Port)

**Code Implementation**:
```javascript
writeBack(instr) {
    const writeReg = this.getWriteRegister(instr);
    if (writeReg && this.registers.hasOwnProperty(writeReg)) {
        // Simulate computation
        this.registers[writeReg] = Math.floor(Math.random() * 100);
        
        // Mark as modified
        setTimeout(() => {
            this.updateRegisterDisplay();
            const regElement = document.querySelector(`[data-reg="${writeReg}"]`);
            if (regElement) {
                regElement.classList.add('modified');
                setTimeout(() => regElement.classList.remove('modified'), 1000);
            }
        }, 100);
    }
}
```

---

## Hazards and Solutions

### What are Pipeline Hazards?

**Pipeline hazards** are situations that prevent the next instruction from executing in its designated clock cycle. They can significantly degrade pipeline performance.

### Types of Hazards

#### 1. Structural Hazards
**Definition**: Hardware resource conflict - two instructions need the same hardware component simultaneously

**Example**: Both IF and MEM stages trying to access memory

**Solution**: 
- Separate instruction and data caches
- Harvard architecture
- Resource duplication

**Not implemented in our simulator** as we assume separate I-cache and D-cache.

#### 2. Data Hazards (RAW - Read After Write)
**Definition**: An instruction depends on the result of a previous instruction still in the pipeline

**Example**:
```assembly
ADD R1, R2, R3    # R1 = R2 + R3 (writes R1 in cycle 5)
SUB R4, R1, R5    # Needs R1 in cycle 3
```

**Problem Timeline**:
```
Cycle:  1    2    3    4    5
ADD:   IF   ID   EX  MEM   WB  ← R1 written here
SUB:        IF   ID   EX  MEM  ← R1 needed here!
```

**Solutions Implemented**:

##### A. Data Forwarding (Bypassing)
Forward result from later pipeline stages to earlier stages without waiting for WB.

```javascript
detectHazard() {
    if (!this.pipeline.ID || !this.pipeline.EX) {
        return false;
    }

    const idInstr = this.pipeline.ID;
    const exInstr = this.pipeline.EX;

    // Check if ID reads register that EX writes
    const exWrites = this.getWriteRegister(exInstr);
    const idReads = this.getReadRegisters(idInstr);

    if (exWrites && idReads.some(reg => reg === exWrites)) {
        // Check if it's a load instruction (needs extra cycle)
        if (exInstr.opcode === 'LW') {
            return true; // Load-use hazard - must stall
        }
        // Otherwise, forwarding can resolve it
        return false;
    }

    return false;
}
```

##### B. Pipeline Stalling
Insert "bubbles" (NOP instructions) to wait for data availability.

```javascript
// Instruction Decode (ID)
if (this.pipeline.ID && !hazard) {
    const instr = this.pipeline.ID;
    cycleState.stages.ID = instr.id;
    this.pipeline.EX = instr;
    this.pipeline.ID = null;
} else if (this.pipeline.ID && hazard) {
    // Stall - keep instruction in ID
    cycleState.stages.ID = this.pipeline.ID.id;
    this.stallCount++;
    this.pipeline.ID.stalls++;
}
```

##### C. Load-Use Hazard (Special Case)
Load instructions create a unique hazard because data isn't available until MEM stage completes.

**Example**:
```assembly
LW  R1, 0(R2)     # Load R1 from memory
ADD R3, R1, R4    # Needs R1 immediately
```

**Timeline with Stall**:
```
Cycle:  1    2    3    4    5    6
LW:    IF   ID   EX  MEM   WB
ADD:        IF   ID  STALL  EX  MEM
```

**Detection Code**:
```javascript
if (exWrites && idReads.some(reg => reg === exWrites)) {
    if (exInstr.opcode === 'LW') {
        return true; // Load-use hazard - must stall
    }
    return false; // Normal hazard - forwarding handles it
}
```

#### 3. Control Hazards (Branch Hazards)
**Definition**: Uncertainty about which instruction to fetch next due to branches

**Example**:
```assembly
BEQ R1, R2, Label    # Branch if equal
ADD R3, R4, R5       # Should this execute?
Label: SUB R6, R7, R8
```

**Solutions** (not fully implemented, but mentioned for completeness):
- Branch prediction
- Delayed branch slots
- Early branch resolution
- Branch target buffer (BTB)

---

## Code Implementation

### Class Structure

```javascript
class PipelineSimulator {
    constructor() {
        this.instructions = [];      // Program instructions
        this.pipeline = {            // 5-stage pipeline state
            IF: null,
            ID: null,
            EX: null,
            MEM: null,
            WB: null
        };
        this.registers = {};         // 32 RISC registers
        this.cycle = 0;              // Current clock cycle
        this.pc = 0;                 // Program counter
        this.stallCount = 0;         // Total stalls
        this.isRunning = false;      // Execution state
        this.timeline = [];          // Execution history
        this.completedInstructions = 0;
    }
}
```

### Key Methods

#### 1. Instruction Parsing
```javascript
parseInstruction(line, index) {
    const parts = line.trim().toUpperCase().replace(/,/g, '').split(/\s+/);
    const opcode = parts[0];
    
    return {
        id: index,              // Unique identifier
        original: line.trim(),  // Original instruction text
        opcode: opcode,         // Operation code
        operands: parts.slice(1), // Operand list
        stage: null,            // Current stage
        cycleEntered: {},       // Cycle tracking
        stalls: 0               // Stall count
    };
}
```

#### 2. Register Dependency Analysis
```javascript
getWriteRegister(instr) {
    const writeOps = ['ADD', 'SUB', 'AND', 'OR', 'XOR', 'SLT', 'LW', 'ADDI'];
    if (writeOps.includes(instr.opcode)) {
        return instr.operands[0]; // Destination register
    }
    return null;
}

getReadRegisters(instr) {
    const reads = [];
    const opcode = instr.opcode;
    
    if (['ADD', 'SUB', 'AND', 'OR', 'XOR', 'SLT'].includes(opcode)) {
        reads.push(instr.operands[1], instr.operands[2]);
    } else if (['ADDI'].includes(opcode)) {
        reads.push(instr.operands[1]);
    } else if (['LW', 'SW'].includes(opcode)) {
        // Parse format: LW R1, 0(R2) -> reads R2
        const match = instr.operands[1]?.match(/\((\w+)\)/);
        if (match) reads.push(match[1]);
    } else if (['BEQ', 'BNE'].includes(opcode)) {
        reads.push(instr.operands[0], instr.operands[1]);
    }
    
    return reads;
}
```

#### 3. Execution Engine
```javascript
executeStage() {
    const hazard = this.detectHazard();
    
    // Track cycle state
    const cycleState = {
        cycle: this.cycle,
        stages: { IF: null, ID: null, EX: null, MEM: null, WB: null },
        stall: hazard
    };

    // Process stages in reverse order (WB → IF)
    // to avoid overwriting data
    
    // Write Back (WB)
    if (this.pipeline.WB) {
        const instr = this.pipeline.WB;
        this.writeBack(instr);
        cycleState.stages.WB = instr.id;
        this.pipeline.WB = null;
        this.completedInstructions++;
    }

    // Memory Access (MEM)
    if (this.pipeline.MEM) {
        const instr = this.pipeline.MEM;
        cycleState.stages.MEM = instr.id;
        this.pipeline.WB = instr;
        this.pipeline.MEM = null;
    }

    // Execute (EX)
    if (this.pipeline.EX) {
        const instr = this.pipeline.EX;
        cycleState.stages.EX = instr.id;
        this.pipeline.MEM = instr;
        this.pipeline.EX = null;
    }

    // Instruction Decode (ID)
    if (this.pipeline.ID && !hazard) {
        const instr = this.pipeline.ID;
        cycleState.stages.ID = instr.id;
        this.pipeline.EX = instr;
        this.pipeline.ID = null;
    } else if (this.pipeline.ID && hazard) {
        // Stall
        cycleState.stages.ID = this.pipeline.ID.id;
        this.stallCount++;
        this.pipeline.ID.stalls++;
    }

    // Instruction Fetch (IF)
    if (!hazard && this.pc < this.instructions.length) {
        const instr = this.instructions[this.pc];
        instr.cycleEntered.IF = this.cycle;
        this.pipeline.IF = instr;
        cycleState.stages.IF = instr.id;
        this.pc++;
    }

    // Move IF to ID
    if (this.pipeline.IF && !hazard && !this.pipeline.ID) {
        this.pipeline.ID = this.pipeline.IF;
        this.pipeline.IF = null;
    }

    this.timeline.push(cycleState);
    this.updateTimeline();
}
```

#### 4. Performance Metrics

##### CPI (Cycles Per Instruction)
```javascript
const cpi = this.completedInstructions > 0 
    ? (this.cycle / this.completedInstructions).toFixed(2) 
    : '-';
```

**Ideal CPI = 1.0** (one instruction completes per cycle)
**Actual CPI > 1.0** due to stalls and hazards

**Formula**:
```
CPI = Total Cycles / Instructions Completed
CPI = (Instructions + Stalls) / Instructions
```

##### Pipeline Efficiency
```
Efficiency = Instructions / (Instructions + Stalls)
Efficiency = 1 / CPI
```

---

## Simulation Flow

### Step-by-Step Execution

```
┌─────────────────────────────────────────────────────────────┐
│ 1. User Input: Load Instructions                            │
└──────────────────┬──────────────────────────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────────────────────────┐
│ 2. Parse Instructions: Create instruction objects           │
└──────────────────┬──────────────────────────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────────────────────────┐
│ 3. Initialize: Reset pipeline, PC, registers, cycle         │
└──────────────────┬──────────────────────────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────────────────────────┐
│ 4. Execute Cycle:                                            │
│    a. Detect hazards                                         │
│    b. Process WB stage                                       │
│    c. Process MEM stage                                      │
│    d. Process EX stage                                       │
│    e. Process ID stage (or stall)                            │
│    f. Process IF stage                                       │
│    g. Update UI                                              │
└──────────────────┬──────────────────────────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────────────────────────┐
│ 5. Check Completion: All instructions finished?             │
└──────────────────┬──────────────────────────────────────────┘
                   │
                   ├─── No ───► Return to Step 4
                   │
                   └─── Yes ──► Show Results & Statistics
```

### Execution Modes

#### Step Mode
```javascript
step() {
    if (this.isComplete()) {
        alert('Simulation complete!');
        return;
    }
    this.cycle++;
    this.executeStage();
    this.updateUI();
}
```
- Execute one clock cycle at a time
- Allows detailed observation
- User controls progression

#### Run Mode
```javascript
async run() {
    if (this.isRunning) return;
    
    this.isRunning = true;
    document.getElementById('runBtn').textContent = '⏸️ Pause';
    
    while (!this.isComplete() && this.isRunning) {
        this.step();
        await this.sleep(500); // Animation delay
    }
    
    this.isRunning = false;
    document.getElementById('runBtn').innerHTML = '<span class="btn-icon">▶️</span>Run';
    
    if (this.isComplete()) {
        alert('Simulation complete!');
    }
}
```
- Automatic execution
- 500ms delay between cycles for visualization
- Can be paused

---

## Visual Components

### 1. Pipeline Stage Display
```javascript
updatePipelineDisplay() {
    const stages = ['IF', 'ID', 'EX', 'MEM', 'WB'];
    
    stages.forEach(stage => {
        const element = document.getElementById(`stage-${stage}`);
        const stageElement = document.querySelector(`[data-stage="${stage}"]`);
        
        if (this.pipeline[stage]) {
            const instr = this.pipeline[stage];
            element.innerHTML = `<div class="instruction-display">${instr.original}</div>`;
            stageElement.classList.add('active');
        } else {
            element.innerHTML = '<div class="empty-state">Empty</div>';
            stageElement.classList.remove('active');
        }
        
        stageElement.classList.remove('stalled');
    });

    // Highlight stalled stage
    if (this.detectHazard() && this.pipeline.ID) {
        const idElement = document.querySelector('[data-stage="ID"]');
        idElement.classList.add('stalled');
    }
}
```

**Visual Feedback**:
- Active stages: highlighted with blue gradient
- Stalled stages: pulsing orange/yellow
- Empty stages: gray with "Empty" text
- Smooth transitions between states

### 2. Execution Timeline
```javascript
updateTimeline() {
    const container = document.getElementById('timeline');
    
    if (this.timeline.length === 0) {
        container.innerHTML = '<div class="timeline-empty">Load instructions...</div>';
        return;
    }

    let html = '<table class="timeline-table"><thead><tr><th>Instruction</th>';
    
    // Column headers for cycles
    for (let i = 1; i <= this.cycle; i++) {
        html += `<th>C${i}</th>`;
    }
    html += '</tr></thead><tbody>';

    // Row for each instruction
    this.instructions.forEach(instr => {
        html += `<tr><td>${instr.original}</td>`;
        
        for (let c = 1; c <= this.cycle; c++) {
            const cycleState = this.timeline[c - 1];
            let cellContent = '';
            let cellClass = '';
            
            // Check for stalls
            if (cycleState.stall && cycleState.stages.ID === instr.id && c > 1) {
                const prevCycle = this.timeline[c - 2];
                if (prevCycle.stages.ID === instr.id) {
                    cellContent = 'STALL';
                    cellClass = 'stall';
                }
            }
            
            // Find which stage instruction is in
            if (!cellContent) {
                for (const [stage, instrId] of Object.entries(cycleState.stages)) {
                    if (instrId === instr.id) {
                        cellContent = stage;
                        cellClass = `stage-${stage}`;
                        break;
                    }
                }
            }
            
            html += `<td class="${cellClass}">${cellContent}</td>`;
        }
        
        html += '</tr>';
    });

    html += '</tbody></table>';
    container.innerHTML = html;
}
```

**Color Coding**:
- IF: Blue (fetching)
- ID: Purple (decoding)
- EX: Pink (executing)
- MEM: Orange (memory access)
- WB: Green (write back - complete!)
- STALL: Red (pipeline bubble)

### 3. Register File Display
```javascript
updateRegisterDisplay() {
    const container = document.getElementById('registers');
    let html = '';
    
    for (const [reg, value] of Object.entries(this.registers)) {
        html += `
            <div class="register-item" data-reg="${reg}">
                <div class="register-name">${reg}</div>
                <div class="register-value">${value}</div>
            </div>
        `;
    }
    
    container.innerHTML = html;
}
```

**Features**:
- 32 RISC registers (R0-R31)
- Real-time value updates
- Animation when modified (flash effect)
- Hover effects for interaction

### 4. Hazard Alerts
```javascript
updateHazardAlert() {
    const alert = document.getElementById('hazardAlert');
    const message = document.getElementById('hazardMessage');
    
    if (this.detectHazard()) {
        const idInstr = this.pipeline.ID;
        const exInstr = this.pipeline.EX;
        message.textContent = `Data hazard detected: ${idInstr.original} depends on ${exInstr.original}`;
        alert.classList.remove('hidden');
    } else {
        alert.classList.add('hidden');
    }
}
```

**Alert Types**:
- Data hazard (RAW)
- Load-use hazard
- Shows which instructions conflict

---

## Performance Analysis

### Example Execution

**Program**:
```assembly
ADD R1, R2, R3    # I1
SUB R4, R1, R5    # I2 (depends on I1)
LW  R6, 0(R1)     # I3 (depends on I1)
ADD R7, R6, R8    # I4 (depends on I3 - LOAD-USE HAZARD!)
```

**Execution Timeline**:
```
Cycle:  1    2    3    4    5    6    7    8    9
I1:    IF   ID   EX  MEM   WB
I2:        IF   ID   EX  MEM   WB
I3:            IF   ID   EX  MEM   WB
I4:                IF   ID  STALL  EX  MEM   WB
```

**Analysis**:
- Total Cycles: 9
- Instructions: 4
- Stalls: 1
- CPI = 9/4 = 2.25
- Efficiency = 4/9 = 44.4%

**Without Pipeline** (sequential execution):
- Cycles = 4 × 5 = 20 cycles
- CPI = 20/4 = 5.0

**Speedup** = 20/9 = 2.22×

---

## Advanced Concepts

### 1. Data Forwarding Paths
```
EX/MEM → EX  (Forwarding from MEM stage to EX stage)
MEM/WB → EX  (Forwarding from WB stage to EX stage)
```

### 2. Bypass Network
Hardware paths that allow results to be forwarded:
- ALU output → ALU input
- Memory data → ALU input
- Reduces need for stalls

### 3. Pipeline Registers
Special registers between stages that hold data:
- IF/ID register
- ID/EX register
- EX/MEM register
- MEM/WB register

### 4. Scoreboarding
Technique to track register status:
- Which registers are being written
- Which instructions are waiting
- When data will be available

---

## Supported Instructions

### R-Type (Register-Register)
```
ADD  Rd, Rs1, Rs2    # Rd = Rs1 + Rs2
SUB  Rd, Rs1, Rs2    # Rd = Rs1 - Rs2
AND  Rd, Rs1, Rs2    # Rd = Rs1 & Rs2
OR   Rd, Rs1, Rs2    # Rd = Rs1 | Rs2
XOR  Rd, Rs1, Rs2    # Rd = Rs1 ^ Rs2
SLT  Rd, Rs1, Rs2    # Rd = (Rs1 < Rs2) ? 1 : 0
```

### I-Type (Immediate)
```
ADDI Rd, Rs1, Imm    # Rd = Rs1 + Imm
LW   Rd, Offset(Rs)  # Rd = Memory[Rs + Offset]
SW   Rs, Offset(Rd)  # Memory[Rd + Offset] = Rs
```

### Branch Instructions
```
BEQ  Rs1, Rs2, Label # Branch if Rs1 == Rs2
BNE  Rs1, Rs2, Label # Branch if Rs1 != Rs2
```

---

## Conclusion

This RISC Pipeline Simulator demonstrates:
1. ✅ How instruction pipelining improves performance
2. ✅ How hazards occur and are detected
3. ✅ Solutions to hazards (forwarding, stalling)
4. ✅ Performance metrics (CPI, efficiency)
5. ✅ Visual representation of pipeline execution

The simulator provides an interactive learning tool for understanding computer architecture concepts, making abstract pipeline theory concrete and observable.

---

## Further Reading

- **Computer Organization and Design** by Patterson & Hennessy
- **Computer Architecture: A Quantitative Approach** by Hennessy & Patterson
- **Digital Design and Computer Architecture** by Harris & Harris
- RISC-V Specification: https://riscv.org/specifications/
- MIPS Architecture: https://www.mips.com/

---

**Created for Computer Architecture & Organization Course**  
**SRM University | 2nd Year**
