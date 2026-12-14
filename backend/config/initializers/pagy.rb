# Pagy defaults for every paginated list.
#
# An out-of-range ?page= serves an empty page instead of raising
# (Pagy only raises when :raise_range_error is set).
Pagy::OPTIONS[:limit] = 5
