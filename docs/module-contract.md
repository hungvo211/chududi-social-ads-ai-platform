# Module contract

## Does it belong in this repository?

Put it here when it uses the shared identifiers, serves CHUDUDI departments or clients, and can be released with the platform.

Give it a separate repository when any of these is true:

- It is sold or can run on its own, as InnSync does.
- Its ownership has to stay legally separate.
- It needs stricter access than the rest of the code.
- It must be released on its own schedule because clients depend on it live.

## Every module must

1. Name an owning department and a responsible person.
2. Use the shared identifiers and never create its own hotel or guest IDs.
3. Write only its own data. Other modules read it through a published view or API.
4. Send work to other departments through the task board.
5. Send every action that spends money, contacts someone or changes a live system to the approval queue.
6. Log each agent run with status, cost and output.
7. Publish 3 to 5 indicators for the company overview.
8. Have an off switch and a manual way to continue.
9. Include tests for permissions.
10. List the commands it accepts in `module.json` ([module commands](../contracts/module-commands/v1/README.md)).

## Folder

`modules/<department>/<function>/` with `README.md`, code, `migrations/` and `tests/`. A module does not import another module's internal code.
