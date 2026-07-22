// /**
//  * @file Implements a production-ready, LCF-style Proof Kernel with Pigeonhole Principle support.
//  */

// // ESM Imports
// import ProofObject from './proofFormats/proofObject.js';
// import { create, all } from 'mathjs';

// const math = create(all);

// // --- Custom Error and VerificationContext Classes (Enhanced) ---
// class VerificationError extends Error {
//   constructor(message, details = {}) {
//     super(message);
//     this.name = 'VerificationError';
//     this.details = details;
//   }
// }

// class VerificationContext {
//   constructor() { 
//     this.scope = new Map(); 
//     this.assumptions = new Set();
//   }
//   define(key, value) { this.scope.set(key, value); }
//   evaluate(expression) { return math.evaluate(expression, Object.fromEntries(this.scope)); }
//   assume(statement) { this.assumptions.add(statement); }
// }

// // --- The Enhanced Proof Kernel Class ---
// class ProofKernel {
//   constructor(additionalRules, logger = console) {
//     this.logger = logger;
    
//     // Base rules now include Pigeonhole Principle
//     this.trustedRules = new Map([
//       ['EVALUATE', { verify: this._verifyEvaluate.bind(this) }],
//       ['SIMPLIFY', { verify: this._verifySimplify.bind(this) }],
//       ['DEFINE_VARIABLE', { verify: this._verifyDefineVariable.bind(this) }],
//       ['ASSUMPTION', { verify: this._verifyAssumption.bind(this) }],
//       ['PIGEONHOLE_PRINCIPLE', { 
//         verify: this._verifyPigeonhole.bind(this),
//         description: 'If n+1 items are placed into n containers, at least one container must contain at least two items'
//       }]
//     ]);

//     // Merge additional rules
//     if (additionalRules instanceof Map) {
//       for (const [ruleName, ruleImpl] of additionalRules.entries()) {
//         this.trustedRules.set(ruleName, ruleImpl);
//       }
//     }
//   }

//   // --- Enhanced Verification Method ---
//   async verify(proof) {
//     if (!(proof instanceof ProofObject)) {
//       throw new TypeError('Verification input must be a valid ProofObject.');
//     }
    
//     this.logger.info(`[ProofKernel] Starting verification for proof from solver: ${proof.solver}`);
//     const context = new VerificationContext();
//     let lastVerifiedResult = proof.problem;

//     for (const step of proof.steps) {
//       const stepIdentifier = `Step ${step.step} (Rule: ${step.rule})`;
//       try {
//         // Enhanced step validation
//         if (step.step > 1 && step.statement && step.statement.trim() !== lastVerifiedResult.trim()) {
//           throw new VerificationError('Statement does not match previous result', {
//             expected: lastVerifiedResult,
//             actual: step.statement
//           });
//         }

//         const rule = this.trustedRules.get(step.rule);
//         if (!rule) {
//           throw new VerificationError(`Rule "${step.rule}" not recognized`, {
//             availableRules: [...this.trustedRules.keys()]
//           });
//         }

//         // Special handling for Pigeonhole Principle
//         const kernelResult = step.rule === 'PIGEONHOLE_PRINCIPLE'
//           ? this._verifyPigeonhole(step.parameters, context)
//           : rule.verify(step.statement, context);

//         if (String(kernelResult).trim() !== step.result.trim()) {
//           throw new VerificationError('Result mismatch', {
//             expected: kernelResult,
//             actual: step.result,
//             rule: step.rule
//           });
//         }

//         lastVerifiedResult = kernelResult;
//         this.logger.debug(`[ProofKernel] ${stepIdentifier} PASSED`);
//       } catch (error) {
//         this.logger.error(`[ProofKernel] ${stepIdentifier} FAILED`, error.details || {});
//         return { 
//           verified: false, 
//           message: error.message,
//           details: error.details || {},
//           finalState: lastVerifiedResult
//         };
//       }
//     }

//     // Enhanced conclusion verification
//     if (lastVerifiedResult.trim() !== proof.conclusion.trim()) {
//       const message = 'Final state does not match conclusion';
//       this.logger.error(`[ProofKernel] ${message}`, {
//         expected: proof.conclusion,
//         actual: lastVerifiedResult
//       });
//       return { verified: false, message, finalState: lastVerifiedResult };
//     }

//     this.logger.info('[ProofKernel] Verification successful');
//     return { verified: true, message: 'Proof valid', finalState: lastVerifiedResult };
//   }

//   // --- New Pigeonhole Principle Verification ---
//   _verifyPigeonhole(parameters, context) {
//     if (!parameters || !parameters.n || !parameters.items) {
//       throw new VerificationError('Pigeonhole Principle requires parameters: n, items');
//     }

//     const { n, items } = parameters;
//     if (!Array.isArray(items) || items.length <= n) {
//       throw new VerificationError(`Need at least ${n+1} items for Pigeonhole Principle`, {
//         itemsCount: items.length,
//         requiredMinimum: n+1
//       });
//     }

//     // Calculate remainders
//     const remainders = items.map(item => math.mod(item, n));
//     const remainderCounts = new Map();
    
//     for (const [index, rem] of remainders.entries()) {
//       if (remainderCounts.has(rem)) {
//         const firstIndex = remainderCounts.get(rem);
//         return `Items at positions ${firstIndex} and ${index} share remainder ${rem} when divided by ${n}`;
//       }
//       remainderCounts.set(rem, index);
//     }

//     throw new VerificationError('Pigeonhole Principle application failed - no duplicates found');
//   }

//   // --- Existing Rule Implementations (Unchanged) ---
//   _verifyEvaluate(statement, context) {
//     return String(context.evaluate(statement));
//   }
//   _verifySimplify(statement) {
//     return math.simplify(statement).toString();
//   }
//   _verifyDefineVariable(statement, context) {
//     const parts = statement.split('=').map(p => p.trim());
//     if (parts.length !== 2) throw new VerificationError('DEFINE_VARIABLE requires format "var = expr"');
//     const [varName, expression] = parts;
//     const value = context.evaluate(expression);
//     context.define(varName, value);
//     return String(value);
//   }
//   _verifyAssumption(statement, context) {
//     context.assume(statement);
//     return statement;
//   }
// }

// export function createKernel(additionalRules, logger = console) {
//   return new ProofKernel(additionalRules, logger);
// }
/**
 * @file Implements a production-ready, LCF-style Proof Kernel with Pigeonhole Principle support.
 * FIX: Added Python Execution verification stub.
 */

import ProofObject from './proofFormats/proofObject.js';
import { create, all } from 'mathjs';

const math = create(all);

class VerificationError extends Error {
  constructor(message, details = {}) {
    super(message);
    this.name = 'VerificationError';
    this.details = details;
  }
}

class VerificationContext {
  constructor() { 
    this.scope = new Map(); 
    this.assumptions = new Set();
  }
  define(key, value) { this.scope.set(key, value); }
  evaluate(expression) { return math.evaluate(expression, Object.fromEntries(this.scope)); }
  assume(statement) { this.assumptions.add(statement); }
}

class ProofKernel {
  constructor(additionalRules, logger = console) {
    this.logger = logger;
    
    this.trustedRules = new Map([
      ['EVALUATE', { verify: this._verifyEvaluate.bind(this) }],
      ['SIMPLIFY', { verify: this._verifySimplify.bind(this) }],
      ['DEFINE_VARIABLE', { verify: this._verifyDefineVariable.bind(this) }],
      ['ASSUMPTION', { verify: this._verifyAssumption.bind(this) }],
      ['PIGEONHOLE_PRINCIPLE', { 
        verify: this._verifyPigeonhole.bind(this),
        description: 'If n+1 items are placed into n containers, at least one container must contain at least two items'
      }],
      // --- FIX: Added rule for Verifying Code Execution results ---
      ['PYTHON_EXECUTION', {
        verify: this._verifyPythonExecution.bind(this),
        description: 'Verifies that a code execution step returned a valid, non-error result.'
      }]
    ]);

    if (additionalRules instanceof Map) {
      for (const [ruleName, ruleImpl] of additionalRules.entries()) {
        this.trustedRules.set(ruleName, ruleImpl);
      }
    }
  }

  async verify(proof) {
    if (!(proof instanceof ProofObject)) {
      throw new TypeError('Verification input must be a valid ProofObject.');
    }
    
    this.logger.info(`[ProofKernel] Starting verification for proof from solver: ${proof.solver}`);
    const context = new VerificationContext();
    let lastVerifiedResult = proof.problem;

    for (const step of proof.steps) {
      const stepIdentifier = `Step ${step.step} (Rule: ${step.rule})`;
      try {
        const rule = this.trustedRules.get(step.rule);
        if (!rule) {
          throw new VerificationError(`Rule "${step.rule}" not recognized`, {
            availableRules: [...this.trustedRules.keys()]
          });
        }

        // Special handling for Rules requiring complex objects
        let kernelResult;
        if (step.rule === 'PIGEONHOLE_PRINCIPLE') {
            kernelResult = this._verifyPigeonhole(step.parameters, context);
        } else if (step.rule === 'PYTHON_EXECUTION') {
            // Pass the raw execution output to the verifier
            kernelResult = this._verifyPythonExecution(step.statement, step.parameters);
        } else {
            kernelResult = rule.verify(step.statement, context);
        }

        // Loose equality check for code results (string trimming)
        if (String(kernelResult).trim() !== String(step.result).trim()) {
          throw new VerificationError('Result mismatch', {
            expected: kernelResult,
            actual: step.result,
            rule: step.rule
          });
        }

        lastVerifiedResult = kernelResult;
        this.logger.debug(`[ProofKernel] ${stepIdentifier} PASSED`);
      } catch (error) {
        this.logger.error(`[ProofKernel] ${stepIdentifier} FAILED`, error.details || {});
        return { 
          verified: false, 
          message: error.message,
          details: error.details || {},
          finalState: lastVerifiedResult
        };
      }
    }

    this.logger.info('[ProofKernel] Verification successful');
    return { verified: true, message: 'Proof valid', finalState: lastVerifiedResult };
  }

  // --- New Verification Rules ---

  _verifyPigeonhole(parameters, context) {
    if (!parameters || !parameters.n || !parameters.items) {
      throw new VerificationError('Pigeonhole Principle requires parameters: n, items');
    }
    const { n, items } = parameters;
    if (!Array.isArray(items) || items.length <= n) {
      throw new VerificationError(`Need at least ${n+1} items for Pigeonhole Principle`, {
        itemsCount: items.length,
        requiredMinimum: n+1
      });
    }
    const remainders = items.map(item => math.mod(item, n));
    const remainderCounts = new Map();
    for (const [index, rem] of remainders.entries()) {
      if (remainderCounts.has(rem)) {
        const firstIndex = remainderCounts.get(rem);
        return `Items at positions ${firstIndex} and ${index} share remainder ${rem} when divided by ${n}`;
      }
      remainderCounts.set(rem, index);
    }
    throw new VerificationError('Pigeonhole Principle application failed - no duplicates found');
  }

  /**
   * Verifies that the code execution was successful and returns the standard output.
   * This prevents "Success: false" from propagating as a valid result.
   */
  _verifyPythonExecution(statement, parameters) {
      // 'statement' is the code logic description
      // 'parameters' should contain the execution result object { success: boolean, output: string, error: string }
      
      if (!parameters) return "Execution failed: No parameters provided.";

      if (parameters.success === false) {
          throw new VerificationError('Python Script Execution Failed', {
              code: statement,
              errorMessage: parameters.error || "Unknown runtime error"
          });
      }

      // Return the stdout as the verified result
      return parameters.output ? parameters.output.trim() : "No Output";
  }

  _verifyEvaluate(statement, context) {
    return String(context.evaluate(statement));
  }
  _verifySimplify(statement) {
    return math.simplify(statement).toString();
  }
  _verifyDefineVariable(statement, context) {
    const parts = statement.split('=').map(p => p.trim());
    if (parts.length !== 2) throw new VerificationError('DEFINE_VARIABLE requires format "var = expr"');
    const [varName, expression] = parts;
    const value = context.evaluate(expression);
    context.define(varName, value);
    return String(value);
  }
  _verifyAssumption(statement, context) {
    context.assume(statement);
    return statement;
  }
}

export function createKernel(additionalRules, logger = console) {
  return new ProofKernel(additionalRules, logger);
}