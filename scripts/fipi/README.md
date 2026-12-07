# ФИПИ open bank → reference tasks

The Nidan task types are modelled on prototypes of the ФИПИ open bank (part 2 of ОГЭ and of
ЕГЭ профильного уровня). These scripts download the bank, convert it to JSON and tag every part 2
task with its exam number and, where one exists, the task type it is modelled into. The result is
stored in the database as an internal reference (`source_tasks`); it is not shown to students
and not committed to the repository.

```sh
python3 -m venv .venv && .venv/bin/pip install -r scripts/fipi/requirements.txt -r scripts/verify/requirements.txt
bun bank:fipi        # fetch.py → parse.py → classify.py, writes data/fipi/part2.json
bun bank:build       # writes everything to the database
```

`fetch.py` downloads page by page with a pause and skips pages already on disk.
