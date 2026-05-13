'use client';

import { useState } from 'react';
import { Upload, FileSpreadsheet, Loader2, CheckCircle2, AlertCircle, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

interface ImportResult {
  email: string;
  status: string;
  error?: string;
}

interface ColumnMapping {
  email: number;
  firstName: number;
  lastName: number;
  patronymic: number;
  phone: number;
}

export default function ImportUsersPage() {
  const [step, setStep] = useState<'upload' | 'mapping' | 'preview' | 'result'>('upload');
  const [rawData, setRawData] = useState<string[][]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [mapping, setMapping] = useState<ColumnMapping>({
    email: -1, firstName: -1, lastName: -1, patronymic: -1, phone: -1,
  });
  const [defaultPassword, setDefaultPassword] = useState('changeme123');
  const [importing, setImporting] = useState(false);
  const [results, setResults] = useState<{ summary: any; results: ImportResult[] } | null>(null);
  const [error, setError] = useState('');

  const parseCSV = (text: string): string[][] => {
    const lines = text.split(/\r?\n/).filter((l) => l.trim());
    return lines.map((line) => {
      const result: string[] = [];
      let current = '';
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') { inQuotes = !inQuotes; continue; }
        if ((ch === ',' || ch === ';' || ch === '\t') && !inQuotes) {
          result.push(current.trim());
          current = '';
          continue;
        }
        current += ch;
      }
      result.push(current.trim());
      return result;
    });
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      const rows = parseCSV(text);
      if (rows.length < 2) {
        setError('Файл должен содержать хотя бы заголовок и одну строку данных');
        return;
      }
      setHeaders(rows[0]);
      setRawData(rows.slice(1));

      // Auto-detect column mapping
      const h = rows[0].map((c) => c.toLowerCase());
      const newMapping = { ...mapping };
      h.forEach((col, i) => {
        if (col.includes('email') || col.includes('почт') || col.includes('e-mail')) newMapping.email = i;
        else if (col.includes('имя') || col.includes('firstname') || col.includes('name')) {
          if (newMapping.firstName === -1) newMapping.firstName = i;
        }
        else if (col.includes('фамил') || col.includes('lastname') || col.includes('surname')) newMapping.lastName = i;
        else if (col.includes('отчеств') || col.includes('patron') || col.includes('middle')) newMapping.patronymic = i;
        else if (col.includes('телефон') || col.includes('phone') || col.includes('тел')) newMapping.phone = i;
      });

      // Try to detect FIO in single column
      h.forEach((col, i) => {
        if (col.includes('фио') || col === 'имя фамилия') {
          newMapping.lastName = i; // will be split later
          newMapping.firstName = i;
        }
      });

      setMapping(newMapping);
      setStep('mapping');
    };
    reader.readAsText(file, 'utf-8');
  };

  const getMappedUsers = () => {
    return rawData.map((row) => {
      let firstName = mapping.firstName >= 0 ? (row[mapping.firstName] || '') : '';
      let lastName = mapping.lastName >= 0 ? (row[mapping.lastName] || '') : '';
      const patronymic = mapping.patronymic >= 0 ? (row[mapping.patronymic] || '') : '';

      // If firstName and lastName point to same column, try to split FIO
      if (mapping.firstName === mapping.lastName && firstName) {
        const parts = firstName.split(/\s+/);
        if (parts.length >= 2) {
          lastName = parts[0];
          firstName = parts[1];
        }
      }

      return {
        email: mapping.email >= 0 ? (row[mapping.email] || '') : '',
        firstName,
        lastName,
        patronymic,
        phone: mapping.phone >= 0 ? (row[mapping.phone] || '') : '',
      };
    }).filter((u) => u.email || u.firstName || u.lastName);
  };

  const doImport = async () => {
    const users = getMappedUsers();
    if (!users.length) return;
    setImporting(true);
    try {
      const res = await fetch('/api/users/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ users, defaultPassword }),
      });
      const data = await res.json();
      setResults(data);
      setStep('result');
    } catch {
      setError('Ошибка импорта');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="p-6 lg:p-8 max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/admin/users" className="p-2 rounded-lg hover:bg-gray-100">
          <ArrowLeft className="w-5 h-5 text-gray-500" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Импорт пользователей</h1>
          <p className="text-sm text-gray-500 mt-1">Загрузите CSV/Excel файл или подключите Google Sheets</p>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6 flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      {step === 'upload' && (
        <div className="card">
          <div className="text-center py-12">
            <FileSpreadsheet className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Загрузите файл</h3>
            <p className="text-sm text-gray-500 mb-6 max-w-md mx-auto">
              Поддерживаются CSV, TSV файлы. Файл должен содержать заголовки столбцов в первой строке.
            </p>
            <div className="flex flex-col items-center gap-4">
              <label className="btn-primary cursor-pointer">
                <Upload className="w-4 h-4" />
                Выбрать файл
                <input type="file" accept=".csv,.tsv,.txt" onChange={handleFile} className="hidden" />
              </label>
            </div>

            <div className="mt-8 p-4 rounded-xl bg-blue-50 border border-blue-200 text-left">
              <p className="font-medium text-blue-800 mb-2">Требования к файлу:</p>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>• <strong>Email</strong> — обязательно (привязка к организации по домену)</li>
                <li>• <strong>Фамилия</strong> — обязательно</li>
                <li>• <strong>Имя</strong> — обязательно</li>
                <li>• Отчество — опционально</li>
                <li>• Телефон — опционально</li>
              </ul>
            </div>

            <div className="mt-6 p-4 rounded-xl bg-amber-50 border border-amber-200 text-left">
              <p className="font-medium text-amber-800 mb-2">Google Sheets:</p>
              <p className="text-sm text-amber-700">
                Откройте таблицу → Файл → Скачать → CSV (.csv) — и загрузите скачанный файл сюда.
                <br />Или: Файл → Опубликовать в интернете → CSV, скопируйте ссылку.
              </p>
            </div>
          </div>
        </div>
      )}

      {step === 'mapping' && (
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Сопоставьте столбцы</h3>
          <p className="text-sm text-gray-500 mb-6">
            Найдено {rawData.length} строк данных. Укажите, какой столбец соответствует каждому полю.
          </p>

          <div className="space-y-4">
            {[
              { key: 'email' as const, label: 'Email *', required: true },
              { key: 'lastName' as const, label: 'Фамилия *', required: true },
              { key: 'firstName' as const, label: 'Имя *', required: true },
              { key: 'patronymic' as const, label: 'Отчество', required: false },
              { key: 'phone' as const, label: 'Телефон', required: false },
            ].map((field) => (
              <div key={field.key} className="flex items-center gap-4">
                <label className="w-32 text-sm font-medium text-gray-700">
                  {field.label}
                </label>
                <select
                  value={mapping[field.key]}
                  onChange={(e) => setMapping({ ...mapping, [field.key]: parseInt(e.target.value) })}
                  className="input-field flex-1"
                >
                  <option value={-1}>{field.required ? '— Выберите столбец —' : '— Не указано —'}</option>
                  {headers.map((h, i) => (
                    <option key={i} value={i}>{h} (столбец {i + 1})</option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          <div className="mt-6">
            <label className="text-sm font-medium text-gray-700">Пароль по умолчанию для новых пользователей:</label>
            <input type="text" value={defaultPassword} onChange={(e) => setDefaultPassword(e.target.value)}
              className="input-field mt-1" />
            <p className="text-xs text-gray-400 mt-1">Пользователи смогут войти с этим паролем</p>
          </div>

          {mapping.email >= 0 && mapping.firstName >= 0 && mapping.lastName >= 0 && (
            <div className="mt-6">
              <h4 className="text-sm font-medium text-gray-700 mb-2">Предпросмотр (первые 5):</h4>
              <div className="overflow-x-auto rounded-lg border border-gray-200">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-gray-50">
                      <th className="px-3 py-2 text-left">Email</th>
                      <th className="px-3 py-2 text-left">Фамилия</th>
                      <th className="px-3 py-2 text-left">Имя</th>
                      <th className="px-3 py-2 text-left">Телефон</th>
                    </tr>
                  </thead>
                  <tbody>
                    {getMappedUsers().slice(0, 5).map((u, i) => (
                      <tr key={i} className="border-t border-gray-100">
                        <td className="px-3 py-2">{u.email || <span className="text-red-500">—</span>}</td>
                        <td className="px-3 py-2">{u.lastName || <span className="text-red-500">—</span>}</td>
                        <td className="px-3 py-2">{u.firstName || <span className="text-red-500">—</span>}</td>
                        <td className="px-3 py-2">{u.phone || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="flex gap-3 mt-6">
            <button onClick={() => setStep('upload')} className="px-4 py-2 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50">
              Назад
            </button>
            <button
              onClick={doImport}
              disabled={mapping.email < 0 || mapping.firstName < 0 || mapping.lastName < 0 || importing}
              className="btn-primary"
            >
              {importing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
              Импортировать {getMappedUsers().length} пользователей
            </button>
          </div>
        </div>
      )}

      {step === 'result' && results && (
        <div className="card">
          <div className="flex items-center gap-3 mb-4">
            <CheckCircle2 className="w-6 h-6 text-emerald-500" />
            <h3 className="text-lg font-semibold text-gray-900">Импорт завершён</h3>
          </div>

          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="p-3 rounded-xl bg-emerald-50">
              <p className="text-2xl font-bold text-emerald-700">{results.summary.created}</p>
              <p className="text-xs text-emerald-600">Создано</p>
            </div>
            <div className="p-3 rounded-xl bg-amber-50">
              <p className="text-2xl font-bold text-amber-700">{results.summary.skipped}</p>
              <p className="text-xs text-amber-600">Пропущено</p>
            </div>
            <div className="p-3 rounded-xl bg-red-50">
              <p className="text-2xl font-bold text-red-700">{results.summary.errors}</p>
              <p className="text-xs text-red-600">Ошибок</p>
            </div>
          </div>

          {results.results.filter((r) => r.status === 'error').length > 0 && (
            <div className="mb-4">
              <h4 className="text-sm font-medium text-red-700 mb-2">Ошибки:</h4>
              <div className="max-h-40 overflow-y-auto text-xs space-y-1">
                {results.results.filter((r) => r.status === 'error').map((r, i) => (
                  <div key={i} className="flex gap-2 text-red-600">
                    <span className="font-mono">{r.email}</span>
                    <span>— {r.error}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-3">
            <Link href="/admin/users" className="btn-primary">
              К списку пользователей
            </Link>
            <button onClick={() => { setStep('upload'); setResults(null); }}
              className="px-4 py-2 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50">
              Импортировать ещё
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
