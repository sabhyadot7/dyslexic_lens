import requests

res = requests.post("http://127.0.0.1:5000/simplify",
                    json={"text": "This is a complex sentence about photosynthesis and biology."})

print(res.json())