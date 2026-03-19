import { spawn, ChildProcessWithoutNullStreams } from 'child_process';
import path from "path";
import os from "os";

export class TerminalManager {
    private sessions: { [id: string]: { terminal: ChildProcessWithoutNullStreams, replId: string; } } = {};

    constructor() {
        this.sessions = {};
    }

    createPty(id: string, replId: string, onData: (data: string, id: number) => void) {
        const shell = os.platform() === 'win32' ? 'powershell.exe' : 'bash';
        const workingDir = path.join(__dirname, `../tmp/${replId}`);

        const term = spawn(shell, [], {
            cwd: workingDir,
            env: process.env,
            shell: true
        });

        term.stdout.on('data', (data) => {
            onData(data.toString(), term.pid || 0);
        });

        term.stderr.on('data', (data) => {
            onData(data.toString(), term.pid || 0);
        });

        term.on('error', (err) => {
            onData(`Terminal Error: ${err.message}\r\n`, term.pid || 0);
        });

        this.sessions[id] = {
            terminal: term,
            replId
        };

        // Send initial newline to trigger prompt
        term.stdin.write('\n');

        return term;
    }

    write(terminalId: string, data: string) {
        this.sessions[terminalId]?.terminal.stdin.write(data);
    }

    clear(terminalId: string) {
        if (this.sessions[terminalId]) {
            this.sessions[terminalId].terminal.kill();
            delete this.sessions[terminalId];
        }
    }
}

