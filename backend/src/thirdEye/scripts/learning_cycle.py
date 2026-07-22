import os
import json
from pymongo import MongoClient
from bson.objectid import ObjectId
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

# --- CONFIGURATION ---
MONGO_URI = os.getenv('MONGO_URI') # Ensure this is in your .env file
DB_NAME = 'your_db_name' # Replace with your actual database name
GROUND_TRUTH_PATH = os.path.join(os.getcwd(), 'ground_truth.json')
LEARNING_RATE = 0.1

def run_cycle():
    print("[FeedbackCycle-PY] Starting automatic outcome verification cycle...")
    
    try:
        client = MongoClient(MONGO_URI)
        db = client[DB_NAME]
        reports_collection = db.predictionreports
        edges_collection = db.knowledgeedges
    except Exception as e:
        print(f"[FeedbackCycle-PY] CRITICAL: Could not connect to MongoDB. Error: {e}")
        return

    # 1. Load ground truth from JSON file
    try:
        with open(GROUND_TRUTH_PATH, 'r') as f:
            ground_truth_entries = json.load(f)
        ground_truth_outcomes = {entry['reportId']: entry['outcome_was_correct'] for entry in ground_truth_entries}
    except Exception as e:
        print(f"[FeedbackCycle-PY] Could not read or parse ground_truth.json. Error: {e}")
        return
        
    if not ground_truth_outcomes:
        print("[FeedbackCycle-PY] No new outcomes found in ground_truth.json. Cycle complete.")
        return

    # 2. Find unverified reports that are in our ground truth file
    report_ids_to_verify = [ObjectId(id) for id in ground_truth_outcomes.keys()]
    query = {
        '_id': {'$in': report_ids_to_verify},
        'status': 'completed',
        'finalReport.accuracyLedgerEntry.verification_status': 'unverified'
    }
    reports_to_verify = list(reports_collection.find(query))

    verified_count = 0
    for report in reports_to_verify:
        report_id_str = str(report['_id'])
        outcome = ground_truth_outcomes.get(report_id_str)
        
        try:
            causal_chain = report['evaluatedAnalysis']['dominantNarrative']['causalChain']
            domain = report.get('domain', 'general')

            if causal_chain and len(causal_chain) > 1:
                adjustment = LEARNING_RATE * 2 if outcome else -LEARNING_RATE
                
                for i in range(len(causal_chain) - 1):
                    source = causal_chain[i]
                    target = causal_chain[i+1]
                    edges_collection.update_one(
                        {'source': source, 'target': target, 'domain': domain},
                        {'$inc': {'weight': adjustment}, '$setOnInsert': {'source': source, 'target': target, 'domain': domain, 'weight': 1.0}},
                        upsert=True
                    )
            
            # 3. Update the report's accuracy ledger
            reports_collection.update_one(
                {'_id': report['_id']},
                {'$set': {
                    'finalReport.accuracyLedgerEntry.verification_status': 'verified',
                    'finalReport.accuracyLedgerEntry.actual_outcome': 'correct' if outcome else 'incorrect'
                }}
            )
            verified_count += 1
            print(f"[FeedbackCycle-PY][{report_id_str}] Outcome verified as {'correct' if outcome else 'incorrect'}. Models retrained.")
        except Exception as e:
            print(f"[FeedbackCycle-PY][{report_id_str}] Error processing report. Skipping. Error: {e}")

    print(f"[FeedbackCycle-PY] Cycle complete. {verified_count} new reports verified and learned from.")
    client.close()

if __name__ == '__main__':
    run_cycle()