import torch
import torch.nn as nn
import torch.nn.functional as F
from torch_geometric.nn import GCNConv, global_mean_pool

class DrugGNN(torch.nn.Module):
    def __init__(self, num_nodes, embedding_dim, hidden_dim, num_classes):
        super(DrugGNN, self).__init__()
        self.embedding = nn.Embedding(num_nodes, embedding_dim)
        self.conv1 = GCNConv(embedding_dim, hidden_dim)
        self.conv2 = GCNConv(hidden_dim, hidden_dim)
        
        # Classifier for link prediction / interaction level prediction
        # We'll concatenate the embeddings of two drugs and pass through a MLP
        self.classifier = nn.Sequential(
            nn.Linear(hidden_dim * 2, hidden_dim),
            nn.ReLU(),
            nn.Dropout(0.2),
            nn.Linear(hidden_dim, num_classes)
        )

    def forward(self, x, edge_index, drug_a_idx, drug_b_idx):
        # x is the node indices
        h = self.embedding(x)
        
        # Graph convolution
        h = self.conv1(h, edge_index)
        h = h.relu()
        h = F.dropout(h, p=0.2, training=self.training)
        h = self.conv2(h, edge_index)
        h = h.relu()
        
        # Get embeddings for the specific drug pair
        h_a = h[drug_a_idx]
        h_b = h[drug_b_idx]
        
        # Combine and classify
        combined = torch.cat([h_a, h_b], dim=-1)
        return self.classifier(combined)

class InteractionPredictor:
    def __init__(self, num_nodes, embedding_dim=64, hidden_dim=128, num_classes=4):
        self.model = DrugGNN(num_nodes, embedding_dim, hidden_dim, num_classes)
        self.device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
        self.model.to(self.device)
        
    def predict(self, edge_index, drug_a_idx, drug_b_idx):
        self.model.eval()
        with torch.no_grad():
            x = torch.arange(self.model.embedding.num_embeddings).to(self.device)
            edge_index = edge_index.to(self.device)
            logits = self.model(x, edge_index, drug_a_idx, drug_b_idx)
            probs = F.softmax(logits, dim=-1)
            return probs
