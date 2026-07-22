import logging
import argparse
import os

# Set up a dedicated logger that writes to action_alerts.log
log_file_path = os.path.join(os.getcwd(), 'action_alerts.log')
handler = logging.FileHandler(log_file_path)
formatter = logging.Formatter('%(asctime)s - %(levelname)s - ReportID[%(report_id)s] - Action[%(action)s] - %(message)s')
handler.setFormatter(formatter)

logger = logging.getLogger('ActionLogger')
logger.setLevel(logging.INFO)
logger.addHandler(handler)

def main():
    parser = argparse.ArgumentParser(description="Log a governance action to a file.")
    parser.add_argument('--report-id', required=True, help='The ID of the report triggering the action.')
    parser.add_argument('--action', required=True, help='The name of the triggered action.')
    parser.add_argument('--details', required=True, help='Details of the alert or action.')
    args = parser.parse_args()

    # Use a dictionary adapter to inject extra info into the log format
    extra_info = {'report_id': args.report_id, 'action': args.action}
    logger.info(args.details, extra=extra_info)
    print(f"Successfully logged action '{args.action}' for report {args.report_id}")

if __name__ == '__main__':
    main()