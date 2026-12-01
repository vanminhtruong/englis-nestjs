"""Server-side multilingual synthesis. Text only; never account identifiers."""
import asyncio, json, sys
import edge_tts

async def synthesize():
    req = json.loads(sys.stdin.buffer.read().decode("utf-8"))
    voice, text = req["voice"], req["text"]
    rate = f'{round((req["speed"] - 1) * 100):+d}%'
    parts = []
    async for chunk in edge_tts.Communicate(text, voice, rate=rate, connect_timeout=8, receive_timeout=12).stream():
        if chunk["type"] == "audio":
            parts.append(chunk["data"])
    if not parts:
        raise RuntimeError("No audio received")
    sys.stdout.buffer.write(b"".join(parts))
    sys.stdout.buffer.flush()

if __name__ == "__main__":
    asyncio.run(synthesize())
