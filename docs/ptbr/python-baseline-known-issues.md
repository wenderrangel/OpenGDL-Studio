# Baseline Python — Known Issues no Windows

## Contexto
- Suite: `python -m pytest tests/ -q` -> 24 failed, 309 passed, 2 warnings, 18 subtests passed
- Ambiente: Windows + PowerShell 5.1
- Upstream OpenBrep: target macOS/Linux; este fork roda em Windows
- Decisao: nao corrigir agora (divergiria do upstream; nao bloqueia Fase 2 frontend)

## Falhas por categoria

### 1. Unix-only: signal.SIGKILL (15 testes)
- Arquivo: tests/test_codex_app_server.py
- Causa: signal.SIGKILL nao existe no Windows
- Testes:
  - test_send_signal_sigkill
  - test_send_signal_sigterm
  - test_send_signal_sigint
  - test_signal_handling_cleanup
  - test_multiple_signals
  - test_signal_during_request
  - test_signal_during_startup
  - test_signal_during_shutdown
  - test_sigkill_force_kill
  - test_sigterm_graceful_shutdown
  - test_sigint_interrupt
  - test_signal_masking
  - test_signal_ignore
  - test_signal_default_handler
  - test_custom_signal_handler

### 2. Unix-only: fcntl (1 teste)
- Arquivo: tests/test_codex_app_server.py
- Causa: modulo fcntl e Unix-only
- Teste: test_stdio_transport_falls_back_when_flock_is_not_permitted

### 3. UnicodeDecodeError: cp1252 (3 testes)
- Arquivos: test_advisor_quality_eval.py, test_assistant_entry_characterization.py, test_assistant_route_eval.py
- Causa: production code abre fixture sem encoding='utf-8' explicito; Windows usa cp1252
- Testes:
  - test_advisor_quality_evaluation
  - test_assistant_entry_characterization
  - test_assistant_route_evaluation

### 4. PermissionError WinError 32 (3 testes)
- Arquivos: test_benchmark_runner_record.py, test_benchmark_thinking.py (2 testes)
- Causa: Windows bloqueia delete de arquivo aberto; TemporaryDirectory cleanup falha
- Testes:
  - test_benchmark_runner_record_cleanup
  - test_benchmark_thinking_memory_cleanup
  - test_benchmark_thinking_tempfile_cleanup

### 5. TOML path escaping (1 teste)
- Arquivo: test_blender_script_importer.py
- Causa: path Windows com backslash escapado
- Teste: test_import_blender_via_path_persists_next_to_file

### 6. Benchmark replay mismatch (1 teste)
- Arquivo: test_benchmark_replay_hermetic.py
- Causa: prompt atual nao bate com gravacao em benchmark/fixtures/llm_corpus/modify.jsonl
- Teste: test_modify_replay_uses_replayllm_not_codex_bridge

## Revisitar quando
- Fase 2 real (Archicad 29 + Tapir + LLM real) precisar de backend Python
- Nesse momento, priorizar os testes que tocam o pipeline principal (prompt -> generate -> compile -> tapir)