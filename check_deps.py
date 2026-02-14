try:
    import torch
    print(f"Torch: {torch.__version__}")
    import torch_geometric
    print(f"PyG: {torch_geometric.__version__}")
except Exception as e:
    print(f"Error: {e}")
