// =========================================================
    // EXACT RATIONAL ARITHMETIC (FRACTIONS LIKE MATRIXCALC.ORG)
    // =========================================================
    function gcd(a, b) {
      a = Math.abs(a); b = Math.abs(b);
      while (b !== 0) { const t = b; b = a % b; a = t; }
      return a || 1;
    }

    function makeFrac(n, d = 1) {
      if (d === 0) throw new Error('División entre cero');
      if (n === 0) return { n: 0, d: 1 };
      if (d < 0) { n = -n; d = -d; }
      const g = gcd(n, d);
      return { n: n / g, d: d / g };
    }

    function parseFrac(val) {
      const s = String(val ?? '').trim().replace(',', '.');
      if (!s) return makeFrac(0, 1);
      if (s.includes('/')) {
        const parts = s.split('/');
        if (parts.length !== 2) return makeFrac(0, 1);
        const num = Number(parts[0]);
        const den = Number(parts[1]);
        if (Number.isNaN(num) || Number.isNaN(den) || den === 0) return makeFrac(0, 1);
        return toFracFromFloat(num / den);
      }
      const f = Number(s);
      if (Number.isNaN(f)) return makeFrac(0, 1);
      return toFracFromFloat(f);
    }

    function toFracFromFloat(x) {
      if (Math.abs(x) < 1e-12) return makeFrac(0, 1);
      if (Number.isInteger(x)) return makeFrac(x, 1);
      const str = x.toString();
      if (!str.includes('e') && !str.includes('E')) {
        const dec = (str.split('.')[1] || '').length;
        if (dec <= 6) {
          const d = Math.pow(10, dec);
          return makeFrac(Math.round(x * d), d);
        }
      }
      let h1 = 1, h2 = 0, k1 = 0, k2 = 1, b = x;
      for (let i = 0; i < 12; i++) {
        const a = Math.floor(b);
        const auxH = a * h1 + h2; h2 = h1; h1 = auxH;
        const auxK = a * k1 + k2; k2 = k1; k1 = auxK;
        const diff = Math.abs(x - h1 / k1);
        if (diff < 1e-9 || k1 > 100000) break;
        b = 1 / (b - a);
      }
      return makeFrac(h1, k1);
    }

    const fAdd = (a, b) => makeFrac(a.n * b.d + b.n * a.d, a.d * b.d);
    const fSub = (a, b) => makeFrac(a.n * b.d - b.n * a.d, a.d * b.d);
    const fMul = (a, b) => makeFrac(a.n * b.n, a.d * b.d);
    const fDiv = (a, b) => makeFrac(a.n * b.d, a.d * b.n);
    const fNeg = (a) => makeFrac(-a.n, a.d);
    const fIsZero = (a) => a.n === 0;
    const fEq = (a, b) => a.n === b.n && a.d === b.d;
    const fStr = (a) => (a.d === 1 ? `${a.n}` : `${a.n}/${a.d}`);

    // =========================================================
    // APP STATE
    // =========================================================
    const state = {
      A: [
        [makeFrac(2), makeFrac(1), makeFrac(0)],
        [makeFrac(1), makeFrac(3), makeFrac(1)],
        [makeFrac(0), makeFrac(1), makeFrac(2)]
      ],
      B: [
        [makeFrac(1), makeFrac(0), makeFrac(2)],
        [makeFrac(0), makeFrac(2), makeFrac(1)],
        [makeFrac(1), makeFrac(1), makeFrac(0)]
      ],
      lastResultMatrix: null,
      lastResultText: '',
      scannedMatrix: null,
      camStream: null,
      hasImage: false
    };

    const fangirlCheers = [
      '✨ ¡Taylor\'s Version aprobada! Matriz resuelta sin errores 💖',
      '🪩 ¡Mirrorball Era! Procedimiento brillante paso a paso ✨',
      '💜 ¡Speak Now & Solve! Álgebra lineal en su mejor era',
      '🌙 ¡Midnights Mastermind! Directo al #1 en Álgebra',
      '🧣 ¡All Too Well! Todo verificado paso a paso'
    ];

    // =========================================================
    // RENDER MATRICES A & B
    // =========================================================
    function renderMatrixGrid(id) {
      const M = state[id];
      const rows = M.length;
      const cols = M[0].length;
      const grid = document.getElementById(`grid${id}`);
      const badge = document.getElementById(`dimBadge${id}`);
      badge.textContent = `${rows}×${cols}`;
      grid.style.gridTemplateColumns = `repeat(${cols}, 54px)`;
      grid.innerHTML = '';

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const input = document.createElement('input');
          input.type = 'text';
          input.value = fStr(M[r][c]);
          input.className = 'matrix-cell';
          input.setAttribute('aria-label', `Matriz ${id} fila ${r + 1} columna ${c + 1}`);
          input.addEventListener('change', (e) => {
            state[id][r][c] = parseFrac(e.target.value);
            e.target.value = fStr(state[id][r][c]);
          });
          grid.appendChild(input);
        }
      }
    }

    function resizeMatrix(id, dRow, dCol) {
      const M = state[id];
      const rows = Math.max(1, Math.min(6, M.length + dRow));
      const cols = Math.max(1, Math.min(6, M[0].length + dCol));
      const next = [];
      for (let r = 0; r < rows; r++) {
        const row = [];
        for (let c = 0; c < cols; c++) {
          row.push(M[r] && M[r][c] ? M[r][c] : makeFrac(0));
        }
        next.push(row);
      }
      state[id] = next;
      renderMatrixGrid(id);
    }

    function fillMatrix(id, mode) {
      const rows = state[id].length;
      const cols = state[id][0].length;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (mode === 'clear') state[id][r][c] = makeFrac(0);
          else if (mode === 'identity') state[id][r][c] = makeFrac(r === c ? 1 : 0);
          else if (mode === 'random') state[id][r][c] = makeFrac(Math.floor(Math.random() * 11) - 5);
        }
      }
      renderMatrixGrid(id);
      showToast(`Matriz ${id} actualizada ✨`);
    }

    function swapMatrices() {
      const temp = state.A;
      state.A = state.B;
      state.B = temp;
      renderMatrixGrid('A');
      renderMatrixGrid('B');
      showToast('Matrices A y B intercambiadas 🔄');
    }

    // =========================================================
    // MATRIX CLASSIFICATION ("¿QUÉ TIPO ES?")
    // =========================================================
    function classifyMatrix(M) {
      const rows = M.length;
      const cols = M[0].length;
      const badges = [];
      const add = (label, desc, emoji) => badges.push({ label, desc, emoji });

      add(`${rows}×${cols}`, rows === cols ? 'Matriz cuadrada' : 'Matriz rectangular', '📐');
      if (rows === 1 && cols > 1) add('Vector Fila', 'Una sola fila', '➡️');
      if (cols === 1 && rows > 1) add('Vector Columna', 'Una sola columna', '⬇️');

      let allZero = true;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (!fIsZero(M[r][c])) allZero = false;
        }
      }
      if (allZero) add('Matriz Nula', 'Todos sus elementos son 0', '🫧');

      if (rows === cols) {
        let isIdentity = true;
        let isDiagonal = true;
        let isScalar = true;
        let isUpper = true;
        let isLower = true;
        let isSymmetric = true;
        let isSkewSymmetric = true;
        const diag0 = M[0][0];

        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const v = M[r][c];
            if (r !== c && !fIsZero(v)) {
              isDiagonal = false;
              isIdentity = false;
              isScalar = false;
            }
            if (r === c) {
              if (!fEq(v, makeFrac(1))) isIdentity = false;
              if (!fEq(v, diag0)) isScalar = false;
              if (!fIsZero(v)) isSkewSymmetric = false;
            }
            if (r > c && !fIsZero(v)) isUpper = false;
            if (r < c && !fIsZero(v)) isLower = false;
            if (!fEq(v, M[c][r])) isSymmetric = false;
            if (!fEq(v, fNeg(M[c][r]))) isSkewSymmetric = false;
          }
        }

        if (isIdentity) add('Identidad (I)', '1 en la diagonal y 0 fuera', '👑');
        else if (isScalar && !allZero) add('Escalar', 'Diagonal con valores iguales', '💎');
        else if (isDiagonal && !allZero) add('Diagonal', 'Solo diagonal principal no nula', '⚡');

        if (isUpper && !isDiagonal) add('Triangular Superior', 'Ceros debajo de la diagonal', '🔺');
        if (isLower && !isDiagonal) add('Triangular Inferior', 'Ceros arriba de la diagonal', '🔻');
        if (isSymmetric) add('Simétrica', 'Cumple A = Aᵀ', '🦋');
        if (isSkewSymmetric && !allZero) add('Antisimétrica', 'Cumple A = −Aᵀ', '🪞');

        const { det } = computeDet(M);
        if (!fIsZero(det)) {
          add('Regular / Invertible', `det = ${fStr(det)} ≠ 0`, '✨');
        } else {
          add('Singular (No invertible)', 'det = 0', '🚧');
        }

        const At = transposeMat(M);
        const prod = multiplyMat(M, At);
        let isOrtho = true;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            if (!fEq(prod[r][c], makeFrac(r === c ? 1 : 0))) isOrtho = false;
          }
        }
        if (isOrtho) add('Ortogonal', 'Cumple A·Aᵀ = I', '💿');

        const sq = multiplyMat(M, M);
        let isIdemp = true;
        let isInvol = true;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            if (!fEq(sq[r][c], M[r][c])) isIdemp = false;
            if (!fEq(sq[r][c], makeFrac(r === c ? 1 : 0))) isInvol = false;
          }
        }
        if (isIdemp && !isIdentity && !allZero) add('Idempotente', 'Cumple A² = A', '♾️');
        if (isInvol && !isIdentity) add('Involutiva', 'Cumple A² = I', '🔁');
      }

      return badges;
    }

    function renderTypeBadges(M, containerId) {
      const container = document.getElementById(containerId);
      const types = classifyMatrix(M);
      container.innerHTML = types.map(t => `
        <div class="type-badge">
          <strong>${t.emoji} ${t.label}</strong>
          <span style="opacity: 0.82;"> · ${t.desc}</span>
        </div>
      `).join('');
    }

    function analyzeSingleMatrix(id) {
      const M = state[id];
      renderOutput({
        title: `Análisis de Matriz ${id}`,
        matrix: M,
        classifyTarget: M,
        steps: [
          `Se inspecciona la matriz ${id} de dimensión ${M.length}×${M[0].length}.`,
          M.length === M[0].length
            ? `Como filas = columnas (${M.length}), es cuadrada y se evalúan simetría, triangularidad, diagonalidad, determinante y ortogonalidad.`
            : `Como filas ≠ columnas, es rectangular (no tiene determinante ni inversa).`
        ]
      });
    }

    // =========================================================
    // MATRIX ALGORITHMS + STEP-BY-STEP GENERATORS
    // =========================================================
    const cloneMat = (M) => M.map(row => row.map(x => makeFrac(x.n, x.d)));

    function transposeMat(M) {
      const rows = M.length, cols = M[0].length;
      const res = Array.from({ length: cols }, () => Array(rows));
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) res[c][r] = M[r][c];
      }
      return res;
    }

    function multiplyMat(A, B) {
      const rA = A.length, cA = A[0].length, cB = B[0].length;
      const res = Array.from({ length: rA }, () => Array(cB).fill(makeFrac(0)));
      for (let i = 0; i < rA; i++) {
        for (let j = 0; j < cB; j++) {
          let sum = makeFrac(0);
          for (let k = 0; k < cA; k++) sum = fAdd(sum, fMul(A[i][k], B[k][j]));
          res[i][j] = sum;
        }
      }
      return res;
    }

    function computeDet(M) {
      const n = M.length;
      const steps = [];
      if (n === 1) {
        steps.push(`Para matriz 1×1, det = ${fStr(M[0][0])}.`);
        return { det: M[0][0], steps };
      }
      if (n === 2) {
        const ad = fMul(M[0][0], M[1][1]);
        const bc = fMul(M[0][1], M[1][0]);
        const det = fSub(ad, bc);
        steps.push(`Fórmula 2×2: (${fStr(M[0][0])})(${fStr(M[1][1])}) − (${fStr(M[0][1])})(${fStr(M[1][0])})`);
        steps.push(`= ${fStr(ad)} − ${fStr(bc)} = ${fStr(det)}`);
        return { det, steps };
      }
      const A = cloneMat(M);
      let det = makeFrac(1);
      let swaps = 0;
      for (let i = 0; i < n; i++) {
        let pivot = i;
        while (pivot < n && fIsZero(A[pivot][i])) pivot++;
        if (pivot === n) {
          steps.push(`Columna ${i + 1} sin pivote distinto de 0 ⇒ la matriz es singular y det = 0.`);
          return { det: makeFrac(0), steps };
        }
        if (pivot !== i) {
          [A[i], A[pivot]] = [A[pivot], A[i]];
          swaps++;
          steps.push(`Intercambio F${i + 1} ↔ F${pivot + 1} (cambia el signo del determinante).`);
        }
        for (let r = i + 1; r < n; r++) {
          if (!fIsZero(A[r][i])) {
            const factor = fDiv(A[r][i], A[i][i]);
            for (let c = i; c < n; c++) {
              A[r][c] = fSub(A[r][c], fMul(factor, A[i][c]));
            }
            steps.push(`F${r + 1} ← F${r + 1} − (${fStr(factor)})·F${i + 1}`);
          }
        }
      }
      const diagTerms = [];
      for (let i = 0; i < n; i++) {
        det = fMul(det, A[i][i]);
        diagTerms.push(fStr(A[i][i]));
      }
      if (swaps % 2 === 1) det = fNeg(det);
      steps.push(`Matriz triangular superior alcanzada. Producto de la diagonal: ${diagTerms.join(' × ')}${swaps % 2 === 1 ? ' × (−1)' : ''} = ${fStr(det)}.`);
      return { det, steps };
    }

    function computeRREF(M, augmentedIdentity = false) {
      const rows = M.length;
      const cols = M[0].length;
      const A = cloneMat(M);
      const I = augmentedIdentity
        ? Array.from({ length: rows }, (_, r) => Array.from({ length: rows }, (__, c) => makeFrac(r === c ? 1 : 0)))
        : null;
      const steps = [];
      let lead = 0;
      let rank = 0;

      for (let r = 0; r < rows; r++) {
        if (lead >= cols) break;
        let i = r;
        while (fIsZero(A[i][lead])) {
          i++;
          if (i === rows) {
            i = r;
            lead++;
            if (lead === cols) break;
          }
        }
        if (lead === cols) break;
        if (i !== r) {
          [A[i], A[r]] = [A[r], A[i]];
          if (I) [I[i], I[r]] = [I[r], I[i]];
          steps.push(`Intercambio F${r + 1} ↔ F${i + 1}`);
        }
        const piv = A[r][lead];
        if (!fEq(piv, makeFrac(1))) {
          for (let c = 0; c < cols; c++) A[r][c] = fDiv(A[r][c], piv);
          if (I) for (let c = 0; c < rows; c++) I[r][c] = fDiv(I[r][c], piv);
          steps.push(`Normalizar pivote: F${r + 1} ← F${r + 1} ÷ (${fStr(piv)})`);
        }
        for (let k = 0; k < rows; k++) {
          if (k !== r && !fIsZero(A[k][lead])) {
            const factor = A[k][lead];
            for (let c = 0; c < cols; c++) A[k][c] = fSub(A[k][c], fMul(factor, A[r][c]));
            if (I) for (let c = 0; c < rows; c++) I[k][c] = fSub(I[k][c], fMul(factor, I[r][c]));
            steps.push(`F${k + 1} ← F${k + 1} − (${fStr(factor)})·F${r + 1}`);
          }
        }
        lead++;
        rank++;
      }
      if (steps.length === 0) steps.push('La matriz ya se encuentra en forma escalonada reducida.');
      return { rref: A, inv: I, rank, steps };
    }

    // =========================================================
    // RUN OPERATIONS
    // =========================================================
    function runBinaryOp(op) {
      const A = state.A, B = state.B;
      const rA = A.length, cA = A[0].length, rB = B.length, cB = B[0].length;
      const steps = [];

      if (op === 'add' || op === 'sub' || op === 'subBA') {
        if (rA !== rB || cA !== cB) {
          return renderError(`Para sumar o restar, A (${rA}×${cA}) y B (${rB}×${cB}) deben tener exactamente las mismas dimensiones.`);
        }
        const left = op === 'subBA' ? B : A;
        const right = op === 'subBA' ? A : B;
        const sym = op === 'add' ? '+' : '−';
        const res = Array.from({ length: rA }, (_, r) =>
          Array.from({ length: cA }, (__, c) => {
            const val = op === 'add' ? fAdd(left[r][c], right[r][c]) : fSub(left[r][c], right[r][c]);
            if (r < 2 && c < 3) steps.push(`Elemento (${r + 1},${c + 1}): ${fStr(left[r][c])} ${sym} ${fStr(right[r][c])} = ${fStr(val)}`);
            return val;
          })
        );
        if (rA * cA > 6) steps.push(`...y así sucesivamente con las ${rA * cA} entradas correspondientes.`);
        renderOutput({
          title: op === 'add' ? 'Suma: A + B' : op === 'sub' ? 'Resta: A − B' : 'Resta: B − A',
          matrix: res,
          classifyTarget: res,
          steps
        });
      } else if (op === 'mul' || op === 'mulBA') {
        const left = op === 'mulBA' ? B : A;
        const right = op === 'mulBA' ? A : B;
        const lName = op === 'mulBA' ? 'B' : 'A';
        const rName = op === 'mulBA' ? 'A' : 'B';
        if (left[0].length !== right.length) {
          return renderError(`No se puede multiplicar ${lName} (${left.length}×${left[0].length}) × ${rName} (${right.length}×${right[0].length}): las columnas de ${lName} deben coincidir con las filas de ${rName}.`);
        }
        const res = multiplyMat(left, right);
        for (let i = 0; i < Math.min(2, left.length); i++) {
          for (let j = 0; j < Math.min(2, right[0].length); j++) {
            const terms = [];
            for (let k = 0; k < left[0].length; k++) {
              terms.push(`(${fStr(left[i][k])})(${fStr(right[k][j])})`);
            }
            steps.push(`C(${i + 1},${j + 1}) = ${terms.join(' + ')} = ${fStr(res[i][j])}`);
          }
        }
        if (left.length * right[0].length > 4) steps.push(`Se repite el producto fila × columna para las ${left.length}×${right[0].length} posiciones.`);
        renderOutput({
          title: `Multiplicación: ${lName} × ${rName}`,
          matrix: res,
          classifyTarget: res,
          steps
        });
      }
    }

    function runOp(op, id) {
      const M = state[id];
      const rows = M.length, cols = M[0].length;

      if (op === 'det') {
        if (rows !== cols) return renderError(`El determinante solo existe para matrices cuadradas (${id} es ${rows}×${cols}).`);
        const { det, steps } = computeDet(M);
        renderOutput({
          title: `Determinante det(${id})`,
          scalar: fStr(det),
          classifyTarget: M,
          steps
        });
      } else if (op === 'inv') {
        if (rows !== cols) return renderError(`La inversa solo existe para matrices cuadradas (${id} es ${rows}×${cols}).`);
        const { det } = computeDet(M);
        if (fIsZero(det)) return renderError(`La matriz ${id} es singular (det = 0), por lo tanto NO tiene inversa.`);
        const { inv, steps } = computeRREF(M, true);
        renderOutput({
          title: `Matriz Inversa ${id}⁻¹ (Gauss-Jordan)`,
          matrix: inv,
          classifyTarget: inv,
          steps: [`Se construye la matriz aumentada [${id} | I] y se reduce a [I | ${id}⁻¹]:`, ...steps]
        });
      } else if (op === 'trans') {
        const res = transposeMat(M);
        renderOutput({
          title: `Transpuesta ${id}ᵀ`,
          matrix: res,
          classifyTarget: res,
          steps: [`Se intercambian filas por columnas: cada entrada (${id}ᵀ)[j,i] = ${id}[i,j]. Dimensión resultante: ${res.length}×${res[0].length}.`]
        });
      } else if (op === 'rank') {
        const { rank, steps } = computeRREF(M, false);
        renderOutput({
          title: `Rango de ${id}`,
          scalar: String(rank),
          classifyTarget: M,
          steps: [...steps, `Número de filas no nulas tras reducción escalonada = ${rank}.`]
        });
      } else if (op === 'rref') {
        const { rref, steps } = computeRREF(M, false);
        renderOutput({
          title: `Forma Escalonada Reducida (Gauss-Jordan) de ${id}`,
          matrix: rref,
          classifyTarget: rref,
          steps
        });
      } else if (op === 'trace') {
        if (rows !== cols) return renderError(`La traza solo se define para matrices cuadradas (${id} es ${rows}×${cols}).`);
        let tr = makeFrac(0);
        const parts = [];
        for (let i = 0; i < rows; i++) {
          tr = fAdd(tr, M[i][i]);
          parts.push(fStr(M[i][i]));
        }
        renderOutput({
          title: `Traza tr(${id})`,
          scalar: fStr(tr),
          classifyTarget: M,
          steps: [`Suma de los elementos de la diagonal principal: ${parts.join(' + ')} = ${fStr(tr)}.`]
        });
      } else if (op === 'pow') {
        if (rows !== cols) return renderError(`Para elevar ${id} a una potencia debe ser cuadrada.`);
        const n = Math.max(0, Math.min(6, parseInt(document.getElementById(`pow${id}`).value || '2', 10)));
        let res = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (__, c) => makeFrac(r === c ? 1 : 0)));
        const steps = [`Calculando ${id}^${n}:`];
        if (n === 0) steps.push(`Toda matriz cuadrada elevada a 0 es la matriz Identidad I.`);
        for (let k = 1; k <= n; k++) {
          res = multiplyMat(res, M);
          steps.push(`Paso ${k}: se multiplica por ${id} para obtener ${id}^${k}.`);
        }
        renderOutput({
          title: `Potencia ${id}^${n}`,
          matrix: res,
          classifyTarget: res,
          steps
        });
      } else if (op === 'scalar') {
        const k = parseFrac(document.getElementById(`scalar${id}`).value);
        const res = M.map(row => row.map(v => fMul(k, v)));
        renderOutput({
          title: `Producto por escalar (${fStr(k)}) · ${id}`,
          matrix: res,
          classifyTarget: res,
          steps: [`Se multiplica cada entrada de ${id} por el escalar ${fStr(k)}.`]
        });
      }
    }

    // =========================================================
    // RENDER OUTPUT + CELEBRATION
    // =========================================================
    function renderMatrixHTML(M) {
      const cols = M[0].length;
      return `
        <div class="matrix-bracket">
          <div class="matrix-grid-inputs" style="grid-template-columns: repeat(${cols}, minmax(44px, auto));">
            ${M.flat().map(v => `
              <div class="matrix-cell" style="display:flex;align-items:center;justify-content:center;padding:0 8px;height:36px;">
                ${fStr(v)}
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    function renderOutput({ title, matrix = null, scalar = null, classifyTarget = null, steps = [] }) {
      document.getElementById('resultTitle').textContent = title;
      const cheer = fangirlCheers[Math.floor(Math.random() * fangirlCheers.length)];
      document.getElementById('fangirlBanner').textContent = cheer;

      const disp = document.getElementById('resultDisplay');
      const actions = document.getElementById('resultActions');

      if (matrix) {
        disp.innerHTML = renderMatrixHTML(matrix);
        state.lastResultMatrix = cloneMat(matrix);
        state.lastResultText = matrix.map(r => r.map(fStr).join('\t')).join('\n');
        actions.classList.remove('hidden');
      } else {
        disp.innerHTML = `<div class="holo-shimmer scalar-pill mono">${scalar}</div>`;
        state.lastResultMatrix = null;
        state.lastResultText = String(scalar);
        actions.classList.add('hidden');
      }

      if (classifyTarget) {
        renderTypeBadges(classifyTarget, 'matrixTypesDisplay');
      }

      const stepsBox = document.getElementById('stepsDisplay');
      document.getElementById('stepsCountBadge').textContent = `${steps.length} ${steps.length === 1 ? 'paso' : 'pasos'}`;
      stepsBox.innerHTML = steps.map((s, idx) => `
        <div class="step-card">
          <strong style="color: var(--accent);">Paso ${idx + 1}:</strong>
          <span class="mono">${s}</span>
        </div>
      `).join('');

      if (typeof confetti === 'function') {
        confetti({
          particleCount: 32,
          spread: 55,
          origin: { y: 0.78 },
          colors: ['#ec4899', '#a855f7', '#38bdf8', '#fde047']
        });
      }
    }

    function renderError(msg) {
      document.getElementById('resultTitle').textContent = '⚠️ Revisa las dimensiones o valores';
      document.getElementById('fangirlBanner').textContent = '💫 No te preocupes, ajusta los datos y vuelve a intentarlo';
      document.getElementById('resultDisplay').innerHTML = `<p style="background: rgba(244,63,94,0.14); color: #e11d48; padding: 12px 16px; border-radius: 14px; font-weight: 700;">${msg}</p>`;
      document.getElementById('resultActions').classList.add('hidden');
      document.getElementById('stepsCountBadge').textContent = '0 pasos';
      document.getElementById('stepsDisplay').innerHTML = `<p style="font-size: 0.8rem; color: var(--text-muted);">${msg}</p>`;
      showToast('Operación no válida para estas dimensiones', '⚠️');
    }

    function copyResultTo(targetId) {
      if (!state.lastResultMatrix) return;
      state[targetId] = cloneMat(state.lastResultMatrix);
      renderMatrixGrid(targetId);
      showToast(`Resultado copiado a Matriz ${targetId} 💖`);
    }

    function copyResultText() {
      if (!state.lastResultText) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(state.lastResultText).then(() => showToast('Copiado al portapapeles 📋'));
      } else {
        const ta = document.createElement('textarea');
        ta.value = state.lastResultText;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        showToast('Copiado al portapapeles 📋');
      }
    }

    // =========================================================
    // CAMERA & OCR SCANNER
    // =========================================================
    const videoEl = document.getElementById('camVideo');
    const canvasEl = document.getElementById('previewCanvas');
    const ctx = canvasEl.getContext('2d');

    async function startCamera() {
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          throw new Error('Navegador sin soporte de cámara');
        }
        state.camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        videoEl.srcObject = state.camStream;
        videoEl.classList.remove('hidden');
        canvasEl.classList.add('hidden');
        document.getElementById('emptyScanPlaceholder').classList.add('hidden');
        document.getElementById('captureCamBtn').classList.remove('hidden');
        document.getElementById('stopCamBtn').classList.remove('hidden');
        showToast('Cámara activada 📸');
      } catch (err) {
        showToast('No se pudo abrir la cámara; puedes subir una imagen o usar el ejemplo ✨', '📷');
      }
    }

    function stopCamera() {
      if (state.camStream) {
        state.camStream.getTracks().forEach(t => t.stop());
        state.camStream = null;
      }
      videoEl.classList.add('hidden');
      document.getElementById('captureCamBtn').classList.add('hidden');
      document.getElementById('stopCamBtn').classList.add('hidden');
    }

    function captureFromCamera() {
      if (!videoEl.videoWidth) return;
      canvasEl.width = videoEl.videoWidth;
      canvasEl.height = videoEl.videoHeight;
      ctx.drawImage(videoEl, 0, 0);
      stopCamera();
      showPreviewCanvas();
    }

    function loadImageFile(file) {
      if (!file) return;
      stopCamera();
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
          const maxW = 900;
          const scale = img.width > maxW ? maxW / img.width : 1;
          canvasEl.width = Math.round(img.width * scale);
          canvasEl.height = Math.round(img.height * scale);
          ctx.drawImage(img, 0, 0, canvasEl.width, canvasEl.height);
          showPreviewCanvas();
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    }

    function loadDemoSampleImage() {
      stopCamera();
      canvasEl.width = 480;
      canvasEl.height = 280;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 480, 280);
      ctx.fillStyle = '#1e1b4b';
      ctx.font = 'bold 42px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      const rows = [
        ['4', '0', '0'],
        ['0', '4', '0'],
        ['0', '0', '4']
      ];
      rows.forEach((r, idx) => {
        ctx.fillText(r[0], 130, 82 + idx * 66);
        ctx.fillText(r[1], 240, 82 + idx * 66);
        ctx.fillText(r[2], 350, 82 + idx * 66);
      });
      showPreviewCanvas();
      showToast('Imagen de ejemplo cargada — ¡presiona Reconocer Matriz! ✨');
    }

    function showPreviewCanvas() {
      canvasEl.classList.remove('hidden');
      document.getElementById('emptyScanPlaceholder').classList.add('hidden');
      state.hasImage = true;
      document.getElementById('runOcrBtn').disabled = false;
    }

    function getPreprocessedCanvas() {
      const tmp = document.createElement('canvas');
      tmp.width = canvasEl.width;
      tmp.height = canvasEl.height;
      const tctx = tmp.getContext('2d');
      tctx.drawImage(canvasEl, 0, 0);
      if (document.getElementById('highContrastToggle').checked) {
        const imgData = tctx.getImageData(0, 0, tmp.width, tmp.height);
        const d = imgData.data;
        for (let i = 0; i < d.length; i += 4) {
          const gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          const bin = gray > 145 ? 255 : 0;
          d[i] = d[i + 1] = d[i + 2] = bin;
        }
        tctx.putImageData(imgData, 0, 0);
      }
      return tmp;
    }

    async function runOCR() {
      if (!state.hasImage) return;
      const box = document.getElementById('ocrStatusBox');
      const statusText = document.getElementById('ocrStatusText');
      const pct = document.getElementById('ocrPercent');
      const bar = document.getElementById('ocrProgressBar');

      box.classList.remove('hidden');
      statusText.textContent = 'Iniciando motor OCR...';
      pct.textContent = '0%';
      bar.style.width = '0%';

      try {
        if (typeof Tesseract === 'undefined') {
          throw new Error('Tesseract.js no pudo cargarse (verifica tu conexión a internet).');
        }
        const processed = getPreprocessedCanvas();
        const result = await Tesseract.recognize(processed, 'eng', {
          logger: (m) => {
            if (m.status === 'recognizing text') {
              const p = Math.round((m.progress || 0) * 100);
              statusText.textContent = 'Leyendo números de la matriz...';
              pct.textContent = `${p}%`;
              bar.style.width = `${p}%`;
            } else {
              statusText.textContent = 'Preparando modelo OCR...';
            }
          }
        });

        const raw = (result.data && result.data.text) ? result.data.text : '';
        const cleanedLines = raw
          .split('\n')
          .map(line => line.replace(/[|\[\](){}]/g, ' ').replace(/[^0-9.\-/\s]/g, ' ').trim())
          .filter(line => /\d/.test(line));

        const finalTxt = cleanedLines.join('\n') || '1 0\n0 1';
        document.getElementById('ocrRawText').value = finalTxt;
        parseOcrTextToMatrix(finalTxt);
        statusText.textContent = '¡Matriz reconocida con éxito! 💖';
        pct.textContent = '100%';
        bar.style.width = '100%';
      } catch (err) {
        statusText.textContent = `No se pudo ejecutar el OCR: ${err.message}. Puedes escribir los números manualmente a la derecha.`;
      }
    }

    function parseOcrTextToMatrix(txt) {
      const lines = txt.split('\n').map(l => l.trim()).filter(Boolean);
      const parsedRows = lines.map(l => l.split(/\s+/).map(tok => parseFrac(tok))).filter(r => r.length > 0);
      if (parsedRows.length === 0) return;

      const maxCols = Math.max(...parsedRows.map(r => r.length));
      const normalized = parsedRows.slice(0, 6).map(r => {
        const row = r.slice(0, 6);
        while (row.length < Math.min(6, maxCols)) row.push(makeFrac(0));
        return row;
      });

      state.scannedMatrix = normalized;
      document.getElementById('ocrDimBadge').textContent = `${normalized.length}×${normalized[0].length}`;
      document.getElementById('ocrMatrixContainer').innerHTML = renderMatrixHTML(normalized);
      renderTypeBadges(normalized, 'ocrTypesDisplay');
    }

    function quickSolveScanned(op) {
      if (!state.scannedMatrix) {
        showToast('Primero reconoce o escribe una matriz ✨', '⚠️');
        return;
      }
      state.A = cloneMat(state.scannedMatrix);
      renderMatrixGrid('A');
      switchTab('calc');
      runOp(op, 'A');
    }

    // =========================================================
    // UI NAVIGATION, THEMES & TOAST
    // =========================================================
    function switchTab(tab) {
      const isCalc = tab === 'calc';
      document.getElementById('viewCalc').classList.toggle('hidden', !isCalc);
      document.getElementById('viewScan').classList.toggle('hidden', isCalc);

      const tCalc = document.getElementById('tabCalc');
      const tScan = document.getElementById('tabScan');
      tCalc.classList.toggle('active', isCalc);
      tCalc.classList.toggle('holo-shimmer', isCalc);
      tScan.classList.toggle('active', !isCalc);
      tScan.classList.toggle('holo-shimmer', !isCalc);
    }

    function setTheme(theme) {
      document.body.setAttribute('data-theme', theme);
      try { localStorage.setItem('matrixstan_theme', theme); } catch (_) {}
      document.querySelectorAll('.theme-btn').forEach(btn => {
        const active = btn.dataset.setTheme === theme;
        btn.style.background = active ? 'var(--accent)' : 'transparent';
        btn.style.color = active ? '#ffffff' : 'var(--text-main)';
      });
    }

    let toastTimer = null;
    function showToast(msg, icon = '✨') {
      const t = document.getElementById('toast');
      document.getElementById('toastMsg').textContent = msg;
      document.getElementById('toastIcon').textContent = icon;
      t.classList.remove('hidden');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        t.classList.add('hidden');
      }, 2600);
    }

    // =========================================================
    // INIT & EVENT LISTENERS
    // =========================================================
    window.addEventListener('DOMContentLoaded', () => {
      renderMatrixGrid('A');
      renderMatrixGrid('B');
      switchTab('calc');

      let savedTheme = 'pastel';
      try { savedTheme = localStorage.getItem('matrixstan_theme') || 'pastel'; } catch (_) {}
      setTheme(savedTheme);

      document.querySelectorAll('.theme-btn').forEach(btn => {
        btn.addEventListener('click', () => setTheme(btn.dataset.setTheme));
      });

      document.getElementById('tabCalc').addEventListener('click', () => switchTab('calc'));
      document.getElementById('tabScan').addEventListener('click', () => switchTab('scan'));
      document.getElementById('openScannerQuickBtn').addEventListener('click', () => switchTab('scan'));

      document.getElementById('startCamBtn').addEventListener('click', startCamera);
      document.getElementById('captureCamBtn').addEventListener('click', captureFromCamera);
      document.getElementById('stopCamBtn').addEventListener('click', stopCamera);
      document.getElementById('demoSampleBtn').addEventListener('click', loadDemoSampleImage);
      document.getElementById('runOcrBtn').addEventListener('click', runOCR);

      document.getElementById('imageUploadInput').addEventListener('change', (e) => {
        if (e.target.files && e.target.files[0]) loadImageFile(e.target.files[0]);
      });

      const dropZone = document.getElementById('dropZone');
      dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.style.borderColor = 'var(--accent)'; });
      dropZone.addEventListener('dragleave', () => { dropZone.style.borderColor = 'var(--input-border)'; });
      dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.style.borderColor = 'var(--input-border)';
        if (e.dataTransfer.files && e.dataTransfer.files[0]) loadImageFile(e.dataTransfer.files[0]);
      });

      document.getElementById('reparseOcrBtn').addEventListener('click', () => {
        parseOcrTextToMatrix(document.getElementById('ocrRawText').value);
        showToast('Matriz actualizada desde texto ✨');
      });

      document.getElementById('sendToABtn').addEventListener('click', () => {
        if (!state.scannedMatrix) return showToast('Escanea o escribe una matriz primero', '⚠️');
        state.A = cloneMat(state.scannedMatrix);
        renderMatrixGrid('A');
        switchTab('calc');
        analyzeSingleMatrix('A');
        showToast('Matriz cargada en A 💖');
      });

      document.getElementById('sendToBBtn').addEventListener('click', () => {
        if (!state.scannedMatrix) return showToast('Escanea o escribe una matriz primero', '⚠️');
        state.B = cloneMat(state.scannedMatrix);
        renderMatrixGrid('B');
        switchTab('calc');
        analyzeSingleMatrix('B');
        showToast('Matriz cargada en B 💖');
      });

      if (typeof lucide !== 'undefined') lucide.createIcons();
    });
