# Backend

Local startup instructions are maintained in the [project README](../README.md).


Installing the backend and dependencies

```bash
cd backend
python -m venv .venv
source .venv/Scripts/activate
python -m pip install fastapi uvicorn
python -m uvicorn main:app --reload
```


To refresh the db port

```
cd backend
python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```