import hashlib
import time
import json
from typing import List, Dict, Any

class Block:
    def __init__(self, index: int, timestamp: float, transactions: List[Dict[str, Any]], previous_hash: str, nonce: int = 0):
        self.index = index
        self.timestamp = timestamp
        self.transactions = transactions
        self.previous_hash = previous_hash
        self.nonce = nonce
        self.hash = self.calculate_hash()

    def calculate_hash(self) -> str:
        block_string = json.dumps({
            "index": self.index,
            "timestamp": self.timestamp,
            "transactions": self.transactions,
            "previous_hash": self.previous_hash,
            "nonce": self.nonce
        }, sort_keys=True).encode()
        return hashlib.sha256(block_string).hexdigest()

class Blockchain:
    def __init__(self):
        self.chain: List[Block] = []
        self.difficulty = 2  # target hash must start with '00'
        self.create_genesis_block()

    def create_genesis_block(self):
        genesis_block = Block(0, time.time(), [{"info": "MedTrust AI Genesis Block"}], "0")
        self.chain.append(genesis_block)

    def get_latest_block(self) -> Block:
        return self.chain[-1]

    def add_block(self, transactions: List[Dict[str, Any]]) -> Block:
        latest = self.get_latest_block()
        new_block = Block(
            index=latest.index + 1,
            timestamp=time.time(),
            transactions=transactions,
            previous_hash=latest.hash
        )
        self.mine_block(new_block)
        self.chain.append(new_block)
        return new_block

    def mine_block(self, block: Block):
        target = "0" * self.difficulty
        while block.hash[:self.difficulty] != target:
            block.nonce += 1
            block.hash = block.calculate_hash()

    def is_chain_valid(self) -> bool:
        for i in range(1, len(self.chain)):
            current = self.chain[i]
            previous = self.chain[i - 1]

            # Recompute hash
            if current.hash != current.calculate_hash():
                return False

            # Check links
            if current.previous_hash != previous.hash:
                return False

            # Check difficulty requirement
            if current.hash[:self.difficulty] != "0" * self.difficulty:
                return False

        return True

    def find_hash_in_blocks(self, file_hash: str) -> Dict[str, Any]:
        """
        Search through all transaction records for matching file hash.
        """
        for block in self.chain:
            for tx in block.transactions:
                if tx.get("file_hash") == file_hash:
                    return {
                        "verified": True,
                        "block_index": block.index,
                        "block_hash": block.hash,
                        "timestamp": block.timestamp,
                        "transaction": tx
                    }
        return {"verified": False}

    def get_serialized_chain(self) -> List[Dict[str, Any]]:
        serialized = []
        for block in self.chain:
            serialized.append({
                "index": block.index,
                "timestamp": block.timestamp,
                "transactions": block.transactions,
                "previous_hash": block.previous_hash,
                "hash": block.hash,
                "nonce": block.nonce
            })
        return serialized
