const rulesInput = document.getElementById('rulesFile');
const inputsInput = document.getElementById('inputsFile');
const runButton = document.getElementById('runButton');
const clearButton = document.getElementById('clearButton');
const message = document.getElementById('message');
const resultsBody = document.getElementById('resultsBody');
const downloadJson = document.getElementById('downloadJson');
const downloadCsv = document.getElementById('downloadCsv');

let latestResults = [];

const setMessage = (text, type = 'info') => {
  message.textContent = text;
  message.className = `message ${type}`;
};

const resetResultsTable = () => {
  resultsBody.innerHTML = `
    <tr>
      <td colspan="7" class="empty">尚未檢核，請先上傳檔案。</td>
    </tr>
  `;
};

const clearResults = () => {
  latestResults = [];
  resetResultsTable();
  downloadJson.disabled = true;
  downloadCsv.disabled = true;
};

const getValueByPath = (obj, path) => {
  if (!path) {
    return undefined;
  }
  return path.split('.').reduce((current, key) => {
    if (current && Object.prototype.hasOwnProperty.call(current, key)) {
      return current[key];
    }
    return undefined;
  }, obj);
};

const normalizeRules = (rawData) => {
  if (!rawData || !Array.isArray(rawData.chapters)) {
    throw new Error('rules.yaml 需要包含 chapters 陣列。');
  }
  const rules = [];
  rawData.chapters.forEach((chapter) => {
    const chapterName = chapter.chapter || chapter.name || '未命名章節';
    const chapterRules = Array.isArray(chapter.rules) ? chapter.rules : [];
    chapterRules.forEach((rule) => {
      rules.push({
        chapter: chapterName,
        rule_id: rule.rule_id || '',
        trigger_event: rule.trigger_event || '',
        severity: rule.severity || '',
        inputs_key: Array.isArray(rule.inputs_key) ? rule.inputs_key : [],
        description: rule.description || ''
      });
    });
  });
  return rules;
};

const evaluateRules = (rules, inputs) => {
  return rules.map((rule) => {
    const missing = rule.inputs_key.filter((key) => getValueByPath(inputs, key) === undefined);
    return {
      chapter: rule.chapter,
      rule_id: rule.rule_id,
      trigger_event: rule.trigger_event,
      severity: rule.severity,
      status: missing.length > 0 ? 'UNKNOWN' : 'PASS',
      missing_data: missing,
      description: rule.description
    };
  });
};

const renderResults = (results) => {
  if (!results.length) {
    resultsBody.innerHTML = `
      <tr>
        <td colspan="7" class="empty">未取得任何規則，請確認 rules.yaml 內容。</td>
      </tr>
    `;
    return;
  }

  resultsBody.innerHTML = results
    .map((result) => {
      const missingDisplay = result.missing_data.length ? result.missing_data.join(', ') : '-';
      return `
        <tr>
          <td>${result.chapter}</td>
          <td>${result.rule_id}</td>
          <td>${result.trigger_event}</td>
          <td>${result.severity}</td>
          <td><span class="status ${result.status.toLowerCase()}">${result.status}</span></td>
          <td>${missingDisplay}</td>
          <td>${result.description}</td>
        </tr>
      `;
    })
    .join('');
};

const parseFile = (file, parser) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      resolve(parser(reader.result));
    } catch (error) {
      reject(error);
    }
  };
  reader.onerror = () => reject(new Error('檔案讀取失敗，請重新選擇檔案。'));
  reader.readAsText(file);
});

const toCsv = (results) => {
  const headers = ['chapter', 'rule_id', 'trigger_event', 'severity', 'status', 'missing_data', 'description'];
  const rows = results.map((result) => [
    result.chapter,
    result.rule_id,
    result.trigger_event,
    result.severity,
    result.status,
    result.missing_data.join('|'),
    result.description
  ]);
  const escapeCell = (value) => {
    const stringValue = value === undefined || value === null ? '' : String(value);
    if (stringValue.includes('"') || stringValue.includes(',') || stringValue.includes('\n')) {
      return `"${stringValue.replace(/"/g, '""')}"`;
    }
    return stringValue;
  };
  return [headers, ...rows]
    .map((row) => row.map(escapeCell).join(','))
    .join('\n');
};

const downloadBlob = (content, filename, type) => {
  const blob = new Blob([content], { type });
  saveAs(blob, filename);
};

const handleRun = async () => {
  if (!rulesInput.files.length || !inputsInput.files.length) {
    setMessage('請同時上傳 rules.yaml 與 inputs.json。', 'error');
    return;
  }

  try {
    setMessage('讀取檔案中...', 'info');
    const [rulesData, inputsData] = await Promise.all([
      parseFile(rulesInput.files[0], (content) => jsyaml.load(content)),
      parseFile(inputsInput.files[0], (content) => JSON.parse(content))
    ]);

    const rules = normalizeRules(rulesData);
    latestResults = evaluateRules(rules, inputsData);
    renderResults(latestResults);
    downloadJson.disabled = false;
    downloadCsv.disabled = false;
    setMessage(`完成檢核，共 ${latestResults.length} 條規則。`, 'success');
  } catch (error) {
    clearResults();
    setMessage(`檔案解析失敗：${error.message}`, 'error');
  }
};

runButton.addEventListener('click', handleRun);
clearButton.addEventListener('click', () => {
  rulesInput.value = '';
  inputsInput.value = '';
  setMessage('已清除檔案與結果。', 'info');
  clearResults();
});

const handleDownloadJson = () => {
  if (!latestResults.length) {
    return;
  }
  downloadBlob(JSON.stringify(latestResults, null, 2), 'rule_results.json', 'application/json');
};

const handleDownloadCsv = () => {
  if (!latestResults.length) {
    return;
  }
  downloadBlob(toCsv(latestResults), 'rule_results.csv', 'text/csv;charset=utf-8');
};

downloadJson.addEventListener('click', handleDownloadJson);
downloadCsv.addEventListener('click', handleDownloadCsv);

resetResultsTable();
