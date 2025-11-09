// Pipeline Simulator
class PipelineSimulator {
    constructor() {
        this.instructions = [];
        this.pipeline = {
            IF: null,
            ID: null,
            EX: null,
            MEM: null,
            WB: null
        };
        this.registers = {};
        this.cycle = 0;
        this.pc = 0;
        this.stallCount = 0;
        this.isRunning = false;
        this.timeline = [];
        this.completedInstructions = 0;
        
        this.initializeRegisters();
        this.initializeUI();
    }

    initializeRegisters() {
        // Initialize 16 RISC registers (R0-R15)
        // R0 is typically hardwired to 0 in many RISC architectures
        for (let i = 0; i < 16; i++) {
            this.registers[`R${i}`] = i === 0 ? 0 : 0;
        }
        this.updateRegisterDisplay();
    }

    initializeUI() {
        // Button event listeners
        document.getElementById('loadBtn').addEventListener('click', () => this.loadInstructions());
        document.getElementById('stepBtn').addEventListener('click', () => this.step());
        document.getElementById('runBtn').addEventListener('click', () => this.run());
        document.getElementById('resetBtn').addEventListener('click', () => this.reset());
        document.getElementById('helpBtn').addEventListener('click', () => this.showHelp());
        
        // Modal event listeners
        document.getElementById('closeModal').addEventListener('click', () => this.hideHelp());
        document.getElementById('closeModalBtn').addEventListener('click', () => this.hideHelp());
        
        // Close modal when clicking outside
        document.getElementById('helpModal').addEventListener('click', (e) => {
            if (e.target.id === 'helpModal') {
                this.hideHelp();
            }
        });
        
        // Close modal with Escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.hideHelp();
            }
        });
    }
    
    showHelp() {
        document.getElementById('helpModal').classList.remove('hidden');
        document.body.style.overflow = 'hidden'; // Prevent background scrolling
    }
    
    hideHelp() {
        document.getElementById('helpModal').classList.add('hidden');
        document.body.style.overflow = ''; // Restore scrolling
    }

    loadInstructions() {
        const input = document.getElementById('instructionInput').value.trim();
        if (!input) {
            alert('Please enter some instructions!');
            return;
        }

        const lines = input.split('\n').filter(line => line.trim());
        this.instructions = lines.map((line, index) => this.parseInstruction(line, index));
        
        this.reset();
        this.updateStats();
        
        // Enable control buttons
        document.getElementById('stepBtn').disabled = false;
        document.getElementById('runBtn').disabled = false;
        document.getElementById('resetBtn').disabled = false;

        this.updateTimeline();
        alert(`Loaded ${this.instructions.length} instructions successfully!`);
    }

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

    step() {
        if (this.isComplete()) {
            alert('Simulation complete!');
            return;
        }

        this.cycle++;
        this.executeStage();
        this.updateUI();
    }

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

    executeStage() {
        const hazard = this.detectHazard();
        
        // Update timeline for current cycle
        const cycleState = {
            cycle: this.cycle,
            stages: { IF: null, ID: null, EX: null, MEM: null, WB: null },
            stall: hazard
        };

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
            // Stall - keep instruction in ID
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
        } else if (this.pipeline.IF) {
            cycleState.stages.IF = this.pipeline.IF.id;
        }

        // Move IF to ID
        if (this.pipeline.IF && !hazard && !this.pipeline.ID) {
            this.pipeline.ID = this.pipeline.IF;
            this.pipeline.IF = null;
        }

        this.timeline.push(cycleState);
        this.updateTimeline();
    }

    detectHazard() {
        if (!this.pipeline.ID || !this.pipeline.EX) {
            return false;
        }

        const idInstr = this.pipeline.ID;
        const exInstr = this.pipeline.EX;

        // Data hazard detection (RAW - Read After Write)
        // Check if ID instruction reads a register that EX instruction writes
        const exWrites = this.getWriteRegister(exInstr);
        const idReads = this.getReadRegisters(idInstr);

        if (exWrites && idReads.some(reg => reg === exWrites)) {
            // Check if it's a load instruction (needs extra cycle)
            if (exInstr.opcode === 'LOAD') {
                return true; // Load-use hazard
            }
            // Otherwise, forwarding can resolve it
            return false;
        }

        return false;
    }

    getWriteRegister(instr) {
        const writeOps = ['ADD', 'SUB', 'MUL', 'DIV', 'AND', 'OR', 'XOR', 'NOT', 
                         'SHL', 'SHR', 'LOAD', 'MOV', 'ADDI', 'SUBI'];
        if (writeOps.includes(instr.opcode)) {
            return instr.operands[0]; // Destination register
        }
        return null;
    }

    getReadRegisters(instr) {
        const reads = [];
        const opcode = instr.opcode;
        
        // R-type instructions (3 register format)
        if (['ADD', 'SUB', 'MUL', 'DIV', 'AND', 'OR', 'XOR', 'SHL', 'SHR'].includes(opcode)) {
            reads.push(instr.operands[1], instr.operands[2]);
        } 
        // I-type instructions (immediate)
        else if (['ADDI', 'SUBI', 'LOAD', 'STORE'].includes(opcode)) {
            reads.push(instr.operands[1]);
        }
        // MOV instruction
        else if (opcode === 'MOV') {
            reads.push(instr.operands[1]);
        }
        // NOT instruction (single operand)
        else if (opcode === 'NOT') {
            reads.push(instr.operands[1]);
        }
        // Branch and compare
        else if (['CMP', 'BEQ', 'BNE', 'BLT', 'BGT'].includes(opcode)) {
            if (instr.operands.length >= 2) {
                reads.push(instr.operands[0], instr.operands[1]);
            }
        }
        
        return reads;
    }

    writeBack(instr) {
        const writeReg = this.getWriteRegister(instr);
        if (writeReg && this.registers.hasOwnProperty(writeReg)) {
            // R0 is hardwired to 0 in RISC - cannot be modified
            if (writeReg === 'R0') {
                return;
            }
            
            // Simulate computation
            const oldValue = this.registers[writeReg];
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

    isComplete() {
        return this.pc >= this.instructions.length && 
               !this.pipeline.IF && !this.pipeline.ID && 
               !this.pipeline.EX && !this.pipeline.MEM && 
               !this.pipeline.WB;
    }

    reset() {
        this.pipeline = { IF: null, ID: null, EX: null, MEM: null, WB: null };
        this.cycle = 0;
        this.pc = 0;
        this.stallCount = 0;
        this.isRunning = false;
        this.timeline = [];
        this.completedInstructions = 0;
        this.initializeRegisters();
        this.updateUI();
    }

    updateUI() {
        this.updatePipelineDisplay();
        this.updateStats();
        this.updateHazardAlert();
    }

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

    updateStats() {
        document.getElementById('cycleCount').textContent = this.cycle;
        document.getElementById('instrCount').textContent = this.instructions.length;
        document.getElementById('stallCount').textContent = this.stallCount;
        
        const cpi = this.completedInstructions > 0 
            ? (this.cycle / this.completedInstructions).toFixed(2) 
            : '-';
        document.getElementById('cpiValue').textContent = cpi;
    }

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

    updateTimeline() {
        const container = document.getElementById('timeline');
        
        if (this.timeline.length === 0) {
            container.innerHTML = '<div class="timeline-empty">Load instructions to see execution timeline</div>';
            return;
        }

        let html = '<table class="timeline-table"><thead><tr><th>Instruction</th>';
        
        // Create column headers for cycles
        for (let i = 1; i <= this.cycle; i++) {
            html += `<th>C${i}</th>`;
        }
        html += '</tr></thead><tbody>';

        // Create row for each instruction
        this.instructions.forEach(instr => {
            html += `<tr><td>${instr.original}</td>`;
            
            for (let c = 1; c <= this.cycle; c++) {
                const cycleState = this.timeline[c - 1];
                let cellContent = '';
                let cellClass = '';
                
                if (cycleState.stall && cycleState.stages.ID === instr.id && c > 1) {
                    const prevCycle = this.timeline[c - 2];
                    if (prevCycle.stages.ID === instr.id) {
                        cellContent = 'STALL';
                        cellClass = 'stall';
                    }
                }
                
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

    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// Initialize simulator when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    const simulator = new PipelineSimulator();
    
    // Load sample instructions
    const sampleInstructions = `ADD R1, R2, R3
SUB R4, R1, R5
MUL R6, R2, R3
LOAD R7, R1, #100
ADD R8, R7, R6
STORE R8, R2, #200
AND R9, R3, R4
OR R10, R5, R6`;
    
    document.getElementById('instructionInput').value = sampleInstructions;
});
