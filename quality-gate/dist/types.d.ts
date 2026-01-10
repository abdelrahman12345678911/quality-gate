export type Severity = 'CRITICAL' | 'HIGH' | 'MEDIUM';
export interface ScanIssue {
    file: string;
    line: number;
    column: number;
    pattern: string;
    severity: Severity;
    snippet: string;
}
export interface SafetyResult {
    passed: boolean;
    issues: ScanIssue[];
}
export interface RuntimeResult {
    passed: boolean;
    loadTimeMs: number;
    consoleErrors: string[];
    uncaughtExceptions: string[];
    canvasFound: boolean;
    canvasDimensions: {
        width: number;
        height: number;
    } | null;
}
export interface DeterminismResult {
    randomCallsDetected: number;
    seedingMechanismFound: boolean;
    isReproducible: boolean;
}
export interface FixResult {
    file: string;
    fixer: string;
    applied: boolean;
    changes?: string;
}
export interface QualityGateResult {
    passed: boolean;
    iterations: number;
    totalTimeMs: number;
    checks: {
        safety: SafetyResult;
        runtime: RuntimeResult;
        determinism: DeterminismResult;
    };
    fixes: FixResult[];
}
export interface CLIOptions {
    fix: boolean;
    json: boolean;
    skip: string[];
    timeout: number;
    verbose: boolean;
}
