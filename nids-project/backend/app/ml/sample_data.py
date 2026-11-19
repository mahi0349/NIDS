"""
NIDS - Sample Dataset Generator

Generates a small, clearly labeled sample NSL-KDD-format dataset for demonstration.
This is SYNTHETIC SAMPLE DATA, not real network traffic.
"""
import os
import random
import csv

import numpy as np

from app.core.config import settings


SAMPLE_PROTOCOLS = ['tcp', 'udp', 'icmp']
SAMPLE_SERVICES = ['http', 'ftp', 'smtp', 'ssh', 'dns', 'telnet', 'private', 'other']
SAMPLE_FLAGS = ['SF', 'S0', 'REJ', 'RSTR', 'SH', 'RSTO', 'S1', 'RSTOS0', 'S3', 'OTH']

NORMAL_LABELS = ['normal']
ATTACK_LABELS = ['neptune', 'smurf', 'back', 'teardrop', 'pod',  # DoS
                 'ipsweep', 'portsweep', 'nmap', 'satan',  # Probe
                 'guess_passwd', 'ftp_write', 'warezclient',  # R2L
                 'buffer_overflow', 'rootkit']  # U2R


def _generate_ip():
    """Generate a random private IP address."""
    return f"192.168.{random.randint(1, 254)}.{random.randint(1, 254)}"


def _generate_normal_record():
    """Generate a sample normal traffic record."""
    return {
        'duration': random.randint(0, 2000),
        'protocol_type': random.choice(SAMPLE_PROTOCOLS),
        'service': random.choice(SAMPLE_SERVICES),
        'flag': 'SF',
        'src_bytes': random.randint(100, 50000),
        'dst_bytes': random.randint(100, 50000),
        'land': 0,
        'wrong_fragment': 0,
        'urgent': 0,
        'hot': random.randint(0, 2),
        'num_failed_logins': 0,
        'logged_in': 1,
        'num_compromised': 0,
        'root_shell': 0,
        'su_attempted': 0,
        'num_root': 0,
        'num_file_creations': random.randint(0, 2),
        'num_shells': 0,
        'num_access_files': random.randint(0, 2),
        'num_outbound_cmds': 0,
        'is_host_login': 0,
        'is_guest_login': 0,
        'count': random.randint(1, 50),
        'srv_count': random.randint(1, 50),
        'serror_rate': round(random.uniform(0, 0.1), 2),
        'srv_serror_rate': round(random.uniform(0, 0.1), 2),
        'rerror_rate': round(random.uniform(0, 0.1), 2),
        'srv_rerror_rate': round(random.uniform(0, 0.1), 2),
        'same_srv_rate': round(random.uniform(0.8, 1.0), 2),
        'diff_srv_rate': round(random.uniform(0, 0.2), 2),
        'srv_diff_host_rate': round(random.uniform(0, 0.1), 2),
        'dst_host_count': random.randint(1, 255),
        'dst_host_srv_count': random.randint(1, 255),
        'dst_host_same_srv_rate': round(random.uniform(0.5, 1.0), 2),
        'dst_host_diff_srv_rate': round(random.uniform(0, 0.3), 2),
        'dst_host_same_src_port_rate': round(random.uniform(0, 0.5), 2),
        'dst_host_srv_diff_host_rate': round(random.uniform(0, 0.1), 2),
        'dst_host_serror_rate': round(random.uniform(0, 0.1), 2),
        'dst_host_srv_serror_rate': round(random.uniform(0, 0.1), 2),
        'dst_host_rerror_rate': round(random.uniform(0, 0.1), 2),
        'dst_host_srv_rerror_rate': round(random.uniform(0, 0.1), 2),
        'label': 'normal',
        'source_ip': _generate_ip(),
        'destination_ip': _generate_ip(),
        'source_port': random.randint(1024, 65535),
        'destination_port': random.choice([80, 443, 22, 21, 25, 53, 8080]),
    }


def _generate_attack_record():
    """Generate a sample attack traffic record."""
    attack = random.choice(ATTACK_LABELS)
    record = _generate_normal_record()

    # Modify features to reflect attack characteristics
    record['label'] = attack
    record['flag'] = random.choice(['S0', 'REJ', 'RSTR', 'SF'])
    record['num_failed_logins'] = random.randint(0, 5)
    record['logged_in'] = random.choice([0, 1])
    record['serror_rate'] = round(random.uniform(0.3, 1.0), 2)
    record['srv_serror_rate'] = round(random.uniform(0.3, 1.0), 2)
    record['same_srv_rate'] = round(random.uniform(0, 0.5), 2)
    record['diff_srv_rate'] = round(random.uniform(0.3, 1.0), 2)
    record['dst_host_serror_rate'] = round(random.uniform(0.3, 1.0), 2)
    record['count'] = random.randint(50, 511)
    record['srv_count'] = random.randint(50, 511)

    if attack in ['neptune', 'smurf', 'back', 'teardrop', 'pod']:
        record['src_bytes'] = random.randint(0, 100)
        record['dst_bytes'] = random.randint(0, 50)
        record['duration'] = 0
    elif attack in ['ipsweep', 'portsweep', 'nmap', 'satan']:
        record['count'] = random.randint(100, 500)
        record['dst_host_count'] = random.randint(200, 255)
    elif attack in ['guess_passwd', 'ftp_write', 'warezclient']:
        record['num_failed_logins'] = random.randint(1, 5)
        record['hot'] = random.randint(2, 10)
    elif attack in ['buffer_overflow', 'rootkit']:
        record['root_shell'] = 1
        record['num_root'] = random.randint(1, 5)
        record['num_compromised'] = random.randint(1, 3)

    return record


def generate_sample_dataset(
    num_records: int = 1000,
    attack_ratio: float = 0.4,
    filename: str = "sample_nsl_kdd.csv"
) -> str:
    """
    Generate a sample NSL-KDD-format dataset.
    
    NOTE: This is SYNTHETIC SAMPLE DATA generated for demonstration purposes.
    It does not represent real network traffic captures.
    """
    random.seed(42)
    np.random.seed(42)
    
    num_attacks = int(num_records * attack_ratio)
    num_normal = num_records - num_attacks
    
    records = []
    for _ in range(num_normal):
        records.append(_generate_normal_record())
    for _ in range(num_attacks):
        records.append(_generate_attack_record())
    
    random.shuffle(records)
    
    filepath = os.path.join(settings.DATA_DIR, "sample", filename)
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    
    # CSV columns: NSL-KDD features + extra IP/port metadata
    nsl_features = [
        'duration', 'protocol_type', 'service', 'flag', 'src_bytes', 'dst_bytes',
        'land', 'wrong_fragment', 'urgent', 'hot', 'num_failed_logins', 'logged_in',
        'num_compromised', 'root_shell', 'su_attempted', 'num_root',
        'num_file_creations', 'num_shells', 'num_access_files', 'num_outbound_cmds',
        'is_host_login', 'is_guest_login', 'count', 'srv_count', 'serror_rate',
        'srv_serror_rate', 'rerror_rate', 'srv_rerror_rate', 'same_srv_rate',
        'diff_srv_rate', 'srv_diff_host_rate', 'dst_host_count', 'dst_host_srv_count',
        'dst_host_same_srv_rate', 'dst_host_diff_srv_rate',
        'dst_host_same_src_port_rate', 'dst_host_srv_diff_host_rate',
        'dst_host_serror_rate', 'dst_host_srv_serror_rate', 'dst_host_rerror_rate',
        'dst_host_srv_rerror_rate', 'label',
        'source_ip', 'destination_ip', 'source_port', 'destination_port',
    ]
    
    with open(filepath, 'w', newline='') as f:
        writer = csv.DictWriter(f, fieldnames=nsl_features)
        writer.writeheader()
        for record in records:
            row = {k: record.get(k, '') for k in nsl_features}
            writer.writerow(row)
    
    return filepath
