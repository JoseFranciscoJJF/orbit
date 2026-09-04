// ORBIT API NEO response shapes (from NASA NeoWs)
export interface NeoFeedResponseDto {
  near_earth_objects: Record<string, NeoObjectDto[]>;
  element_count: number;
}

export interface NeoObjectDto {
  id: string;
  name: string;
  absolute_magnitude_h: number;
  estimated_diameter: {
    kilometers: {
      estimated_diameter_min: number;
      estimated_diameter_max: number;
    };
  };
  is_potentially_hazardous_asteroid: boolean;
  is_sentry_object: boolean;
  close_approach_data: CloseApproachDto[];
}

export interface CloseApproachDto {
  close_approach_date: string;
  relative_velocity: { kilometers_per_second: string };
  miss_distance: { kilometers: string; lunar: string };
  orbiting_body: string;
}
