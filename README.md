# RISC Pipeline Simulator

A modern, interactive web-based simulator for visualizing the 5-stage RISC pipeline with hazard detection and data forwarding.

![Pipeline Simulator](https://img.shields.io/badge/Version-1.0-blue) ![License](https://img.shields.io/badge/License-MIT-green)

## 🎯 Features

### Core Functionality
- **5-Stage Pipeline Simulation**: IF (Instruction Fetch), ID (Instruction Decode), EX (Execute), MEM (Memory Access), WB (Write Back)
- **RISC Architecture**: Classic Reduced Instruction Set Computer design
- **Hazard Detection**: Automatically detects data hazards (RAW - Read After Write)
- **Pipeline Stalling**: Simulates pipeline stalls for load-use hazards
- **Data Forwarding**: Implements forwarding to minimize stalls
- **Step-by-Step Execution**: Execute instructions one cycle at a time
- **Continuous Execution**: Run the entire program with animated visualization
- **Execution Timeline**: Visual table showing instruction progress through pipeline stages

### User Interface
- **Terminal Aesthetic**: Retro green-on-black terminal look with CRT scan lines
- **Modern Design**: Clean, monospaced font with smooth animations
- **Real-time Updates**: Live visualization of pipeline stages
- **Register File Display**: View all 16 RISC registers (R0-R15) with real-time updates
- **Performance Metrics**: Track cycles, instructions, stalls, and CPI (Cycles Per Instruction)
- **Responsive Layout**: Works on desktop, tablet, and mobile devices
- **Dark Theme**: Classic terminal green with glowing effects

## 🚀 Getting Started

### Installation

1. **Clone or Download** this repository to your local machine
2. No build process or dependencies required - it's pure HTML, CSS, and JavaScript!

### Running the Simulator

Simply open `index.html` in any modern web browser:
- Double-click the file, or
- Right-click and select "Open with" → your preferred browser
- Or drag and drop into an open browser window

## 📖 How to Use

### Loading Instructions

1. **Enter Instructions**: Type or paste RISC assembly instructions in the text area
   - One instruction per line
   - Comma-separated operands are supported
   - Case-insensitive

2. **Click "Load Instructions"**: This parses and loads your program
   - Enables the control buttons
   - Initializes the execution timeline

### Running the Simulation

#### Step Mode
- **Step Button**: Execute one clock cycle at a time
- Watch instructions move through each pipeline stage
- Observe hazard detection and stalling in real-time

#### Run Mode
- **Run Button**: Automatically step through all cycles
- 500ms delay between cycles for visualization
- Click again to pause execution

### Control Buttons

- **📥 Load Instructions**: Parse and load the program
- **⏭️ Step**: Execute one clock cycle
- **▶️ Run**: Auto-execute with animation
- **🔄 Reset**: Clear pipeline and restart

## 📝 Supported Instructions

### Arithmetic Operations
```assembly
ADD  R1, R2, R3    # R1 = R2 + R3 (Register)
SUB  R4, R5, R6    # R4 = R5 - R6 (Register)
MUL  R7, R8, R9    # R7 = R8 * R9 (Multiply)
DIV  R1, R2, R3    # R1 = R2 / R3 (Divide)
ADDI R1, R2, #10   # R1 = R2 + 10 (Immediate)
SUBI R4, R5, #5    # R4 = R5 - 5 (Immediate)
```

### Logical Operations
```assembly
AND  R1, R2, R3    # R1 = R2 & R3 (Bitwise AND)
OR   R4, R5, R6    # R4 = R5 | R6 (Bitwise OR)
XOR  R7, R8, R9    # R7 = R8 ^ R9 (Bitwise XOR)
NOT  R1, R2        # R1 = ~R2 (Bitwise NOT)
SHL  R3, R4, R5    # R3 = R4 << R5 (Shift Left)
SHR  R6, R7, R8    # R6 = R7 >> R8 (Shift Right)
```

### Data Transfer
```assembly
MOV   R1, R2       # R1 = R2 (Move register)
LOAD  R1, R2, #100 # R1 = Memory[R2 + 100]
STORE R3, R4, #200 # Memory[R4 + 200] = R3
```

### Control Flow
```assembly
CMP    R1, R2      # Compare R1 and R2 (sets flags)
BEQ    R1, R2, #8  # Branch if R1 == R2
BNE    R3, R4, #12 # Branch if R3 != R4
BLT    R5, R6, #16 # Branch if R5 < R6
BGT    R7, R8, #20 # Branch if R7 > R8
BRANCH #24         # Unconditional branch
```

### Special Notes
- **R0 Register**: R0 is hardwired to 0 (cannot be modified)
- **Immediate Values**: Prefix with # (e.g., #100)
- **Register Count**: 16 registers (R0-R15)

## 🔍 Understanding the Display

### Pipeline Stages

Each stage shows the current instruction being processed:
- **IF** (Blue): Fetching instruction from memory
- **ID** (Purple): Decoding instruction and reading registers
- **EX** (Pink): Executing ALU operation
- **MEM** (Orange): Accessing memory (for load/store)
- **WB** (Green): Writing result back to register file

### Hazard Alerts

When a data hazard is detected:
- ⚠️ Yellow alert appears below pipeline
- Affected stage highlights in yellow
- Shows which instructions are causing the hazard

### Execution Timeline

Color-coded table showing instruction flow:
- Each row represents an instruction
- Each column represents a clock cycle
- Cell colors match pipeline stages
- **STALL** cells shown in yellow for pipeline bubbles

### Performance Metrics

- **Cycle**: Current clock cycle number
- **Instructions**: Total instructions loaded
- **Stalls**: Number of pipeline stalls (bubbles)
- **CPI**: Cycles Per Instruction (lower is better, ideal = 1.0)

## 💡 Example Programs

### Simple Program (No Hazards)
```assembly
ADD R1, R2, R3
MUL R4, R5, R6
AND R7, R8, R9
SUB R10, R11, R12
```

### Program with Data Hazard (Forwarding)
```assembly
ADD R1, R2, R3
SUB R4, R1, R5    # RAW hazard on R1 (forwarding resolves)
```

### Program with Load-Use Hazard
```assembly
LOAD R1, R2, #100
ADD R3, R1, R4    # Load-use hazard (requires stall)
```

### Complex RISC Program
```assembly
LOAD R1, R0, #100
LOAD R2, R0, #200
ADD R3, R1, R2
MUL R4, R3, R1
SUB R5, R4, R2
STORE R5, R0, #300
AND R6, R3, R4
OR R7, R5, R6
```

### Program with Immediate Values
```assembly
ADDI R1, R0, #50
SUBI R2, R1, #10
MUL R3, R1, R2
LOAD R4, R3, #100
```

## 🎓 Educational Features

This simulator helps students understand:

1. **RISC Philosophy**: Simple, fixed-length instructions with load/store architecture
2. **Pipeline Parallelism**: How multiple instructions execute simultaneously
3. **Data Hazards**: RAW dependencies between instructions
4. **Hazard Resolution**: Stalling vs. forwarding techniques
5. **Performance Impact**: How hazards affect CPI
6. **Instruction Flow**: Movement through pipeline stages
7. **Register Usage**: How values are read and written (including R0 special case)

## 🛠️ Technical Details

### Architecture
- **Pure JavaScript**: No frameworks or libraries required
- **Event-Driven**: Responsive user interactions
- **Modular Design**: Clean class-based architecture

### Browser Compatibility
- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

### File Structure
```
Pipeline Simulator Web App/
├── index.html          # Main HTML structure
├── styles.css          # Modern CSS styling
├── script.js           # Simulation logic
└── README.md          # This file
```

## 📊 Performance Metrics Explained

### CPI (Cycles Per Instruction)
- **Ideal CPI = 1.0**: Perfect pipelining, no stalls
- **CPI > 1.0**: Indicates hazards and stalls
- **Formula**: Total Cycles ÷ Instructions Completed

### Pipeline Efficiency
```
Efficiency = Instructions / (Instructions + Stalls)
```

## 🎨 Customization

### Changing Colors
Edit `styles.css` and modify the CSS variables in `:root`:
```css
:root {
    --primary: #6366f1;        /* Main accent color */
    --success: #10b981;        /* Success/complete */
    --danger: #ef4444;         /* Errors/reset */
    --warning: #f59e0b;        /* Hazards/stalls */
}
```

### Animation Speed
In `script.js`, modify the delay in the `run()` method:
```javascript
await this.sleep(500);  // Change 500 to desired milliseconds
```

## 🐛 Known Limitations

- Branch prediction not implemented (assumes not taken)
- Memory latency not simulated
- Cache effects not modeled
- Simplified register values (random numbers for demonstration)
- R0 hardwired to 0 (RISC convention)
- No pipeline flushing on branches

## 🤝 Contributing

Feel free to extend this simulator with:
- Additional RISC instructions
- Branch prediction algorithms
- Cache simulation
- More sophisticated hazard detection
- Performance statistics
- Multiple pipeline configurations

## 📄 License

This project is open source and available for educational use.

## 👨‍🎓 Course Information

Developed for **Computer Architecture and Organization** course  
SRM University  
2nd Year

## 🙏 Acknowledgments

Built with modern web technologies for an interactive learning experience in computer architecture.

---

**Happy Learning! 🚀**

For questions or improvements, feel free to modify and enhance this simulator!
