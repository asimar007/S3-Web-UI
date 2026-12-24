export interface S3Object {
  Key: string;
  Size: number;
  LastModified: string;
}

export interface S3Response {
  files: S3Object[];
  folders: string[];
  /** Set when S3 has more entries after this listing. */
  nextToken?: string;
}

export interface BucketConfig {
  bucketName: string;
  awsRegion: string;
}
